"""Regress the actual Pages archive and fail closed on hidden input."""
import hashlib
import importlib.util
import io
import json
import os
from pathlib import Path
import subprocess
import tarfile
import tempfile
import unittest

SPEC = importlib.util.spec_from_file_location('pages_packager', Path(__file__).resolve().parents[1] / 'tools/package-pages-artifact.py')
PACKAGER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(PACKAGER)
SHA = 'a' * 40


class PagesArtifactTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.site = self.root / 'site'
        self.site.mkdir()
        self.archive = self.root / 'artifact.tar'
        for name in PACKAGER.REQUIRED_FILES:
            if name == 'deployment-sha.txt':
                self.write(name, (SHA + '\n').encode())
            elif name == '.nojekyll':
                self.write(name, b'')
            else:
                self.write(name, b'{"public":true}\n')
        self.write('index.html', b'<h1>BANHALMI</h1>\n')
        self.write('hu/index.html', '<h1>Portr\u00e9</h1>\n'.encode())

    def write(self, name, data):
        target = self.site / name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        return target

    def pack(self):
        return PACKAGER.package(self.site, self.archive, SHA)

    def test_preserves_discovery_and_all_visible_file_bytes(self):
        report = self.pack()
        with tarfile.open(self.archive) as archive:
            names = archive.getnames()
            self.assertIn('./.well-known/agent.json', names)
            self.assertIn('./.well-known/tdmrep.json', names)
            self.assertIn('./.nojekyll', names)
            for member in archive:
                if member.isfile():
                    self.assertTrue(member.name.startswith('./'))
                    self.assertEqual(archive.extractfile(member).read(), (self.site / member.name[2:]).read_bytes())
        self.assertTrue(report['byte_identity_verified'])
        self.assertEqual(report['expected_commit'], SHA)
        self.assertEqual(report['preserved_hidden_files'], ['.nojekyll', '.well-known/agent.json', '.well-known/tdmrep.json'])

    def test_source_is_not_changed(self):
        before = {p.relative_to(self.site): p.read_bytes() for p in self.site.rglob('*') if p.is_file()}
        self.pack()
        after = {p.relative_to(self.site): p.read_bytes() for p in self.site.rglob('*') if p.is_file()}
        self.assertEqual(before, after)

    def test_known_non_public_hidden_files_stay_excluded(self):
        self.write('.DS_Store', b'junk')
        self.write('assets/.DS_Store', b'junk')
        self.write('.gitignore', b'node_modules/\n')
        self.write('docs/.responsive-4k-audit-ready', b'ready')
        self.pack()
        with tarfile.open(self.archive) as archive:
            hidden_files = sorted(
                m.name for m in archive
                if m.isfile() and any(p.startswith('.') for p in Path(m.name[2:]).parts)
            )
            self.assertEqual(hidden_files, ['./.nojekyll', './.well-known/agent.json', './.well-known/tdmrep.json'])
            self.assertNotIn('./.gitignore', archive.getnames())

    def test_all_docs_are_source_only_and_never_published(self):
        self.write('docs/release-checklist.md', b'Internal release checklist.\n')
        self.write('docs/private/customer-notes.json', b'{"synthetic":true}\n')
        self.write('press-institutional-evidence.json', b'{"public":true}\n')
        report = self.pack()
        with tarfile.open(self.archive) as archive:
            names = set(archive.getnames())
            self.assertFalse(any(name == './docs' or name.startswith('./docs/') for name in names))
            self.assertIn('./press-institutional-evidence.json', names)
            self.assertIn('./.well-known/agent.json', names)
            self.assertIn('./.well-known/tdmrep.json', names)
        self.assertTrue((self.site / 'docs/release-checklist.md').is_file())
        self.assertTrue(report['byte_identity_verified'])

    def test_source_only_audit_ledgers_are_hidden_from_branch_pages_build(self):
        repo_root = Path(__file__).resolve().parents[1]
        for filename in ('authority-evidence-audit-ledger-20261010.json',
                         'authority-evidence-audit-ledger-20261010.md'):
            self.assertFalse((repo_root / 'docs' / filename).exists())
            self.assertTrue((repo_root / '.github' / 'internal-evidence' / filename).is_file())

    def test_unknown_hidden_file_is_rejected(self):
        self.write('.env', b'not-a-real-secret')
        with self.assertRaisesRegex(ValueError, 'Unreviewed hidden'):
            self.pack()

    def test_unknown_hidden_directory_is_rejected(self):
        self.write('assets/.cache/data', b'internal')
        with self.assertRaisesRegex(ValueError, 'Unreviewed hidden'):
            self.pack()

    def test_additional_well_known_file_requires_review(self):
        self.write('.well-known/unreviewed.json', b'{}')
        with self.assertRaisesRegex(ValueError, 'Unreviewed hidden'):
            self.pack()

    def test_non_public_tree_is_rejected(self):
        self.write('.github/workflows/never-public.yml', b'name: internal')
        with self.assertRaisesRegex(ValueError, 'Non-public tree'):
            self.pack()

    def test_symlink_is_rejected(self):
        (self.site / 'external').symlink_to(self.root)
        with self.assertRaisesRegex(ValueError, 'Symlinks'):
            self.pack()

    def test_repeated_inode_is_stored_as_regular_bytes(self):
        os.link(self.site / 'index.html', self.site / 'copy.html')
        self.pack()
        with tarfile.open(self.archive) as archive:
            self.assertTrue(all(member.isfile() or member.isdir() for member in archive))
            self.assertEqual(archive.extractfile('./copy.html').read(), (self.site / 'index.html').read_bytes())

    def test_missing_discovery_file_is_rejected(self):
        (self.site / '.well-known/agent.json').unlink()
        with self.assertRaisesRegex(ValueError, 'Missing required discovery'):
            self.pack()

    def test_missing_image_tdm_file_is_rejected(self):
        (self.site / '.well-known/tdmrep.json').unlink()
        with self.assertRaisesRegex(ValueError, 'Missing required discovery'):
            self.pack()

    def test_missing_nojekyll_is_rejected(self):
        (self.site / '.nojekyll').unlink()
        with self.assertRaisesRegex(ValueError, 'Missing required discovery'):
            self.pack()

    def test_wrong_deployment_sha_is_rejected(self):
        self.write('deployment-sha.txt', ('b' * 40).encode())
        with self.assertRaisesRegex(ValueError, 'deployment SHA'):
            self.pack()

    def test_output_inside_site_is_rejected(self):
        with self.assertRaisesRegex(ValueError, 'outside'):
            PACKAGER.package(self.site, self.site / 'artifact.tar', SHA)

    def test_repeat_pack_is_deterministic(self):
        self.assertEqual(self.pack()['archive_sha256'], self.pack()['archive_sha256'])

    def test_tar_byte_drift_is_rejected(self):
        expected = PACKAGER.public_manifest(self.site)
        self.write('index.html', b'changed')
        self.pack()
        with self.assertRaisesRegex(ValueError, 'byte_drift'):
            PACKAGER.verify_archive(self.archive, expected)

    def test_extra_tar_member_is_rejected(self):
        self.pack()
        with tarfile.open(self.archive, 'a') as archive:
            info = tarfile.TarInfo('./unexpected.txt')
            info.size = 1
            archive.addfile(info, io.BytesIO(b'x'))
        with self.assertRaisesRegex(ValueError, 'Unexpected tar member'):
            PACKAGER.verify_archive(self.archive, PACKAGER.public_manifest(self.site))

    def test_duplicate_tar_member_is_rejected(self):
        self.pack()
        with tarfile.open(self.archive, 'a') as archive:
            info = tarfile.TarInfo('./index.html')
            info.size = 1
            archive.addfile(info, io.BytesIO(b'x'))
        with self.assertRaisesRegex(ValueError, 'duplicate tar member'):
            PACKAGER.verify_archive(self.archive, PACKAGER.public_manifest(self.site))

    def test_pages_tar_matches_official_root_shape(self):
        self.pack()
        with tarfile.open(self.archive) as archive:
            names = archive.getnames()
            self.assertEqual(names[0], '.')
            self.assertIn('./index.html', names)
            self.assertIn('./.well-known', names)
            self.assertIn('./.well-known/agent.json', names)
            self.assertIn('./.well-known/tdmrep.json', names)
            self.assertIn('./.nojekyll', names)
            self.assertNotIn('index.html', names)

    def test_official_v4_exclusion_reproduces_missing_discovery(self):
        # Reproduce the old Pages v4 "exclude hidden paths" behaviour in Python.
        # Do not depend on GNU tar --exclude regexes; BSD tar treats them differently
        # and can emit an empty archive on macOS hosts.
        with tarfile.open(self.archive, 'w') as archive:
            for path in sorted(self.site.rglob('*')):
                rel = path.relative_to(self.site)
                if any(part.startswith('.') for part in rel.parts):
                    continue
                arcname = '.' if rel == Path('.') else './' + rel.as_posix()
                if path.is_dir():
                    info = tarfile.TarInfo(arcname)
                    info.type = tarfile.DIRTYPE
                    archive.addfile(info)
                elif path.is_file():
                    info = archive.gettarinfo(str(path), arcname=arcname)
                    with path.open('rb') as stream:
                        archive.addfile(info, stream)
        with tarfile.open(self.archive) as archive:
            self.assertNotIn('./.well-known/agent.json', archive.getnames())
            self.assertNotIn('./.well-known/tdmrep.json', archive.getnames())
            self.assertIn('./index.html', archive.getnames())


if __name__ == '__main__':
    unittest.main()
