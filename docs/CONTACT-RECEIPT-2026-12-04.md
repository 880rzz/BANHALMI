# BANHALMI contact receipt

Applies to the standard EN, DE-AT and HU contact forms, not to the quote calculator's preliminary estimate or optional emailed copy.

- The form records an immutable local snapshot of the submitted customer fields and displays it only after the gateway acknowledges successful delivery to the BANHALMI team.
- The customer-email status is separate. If the team has received the enquiry but the gateway did not confirm the customer email, the form displays the receipt and tells the visitor not to submit again. Unverified team delivery does not reset or count a lead.
- The response time displayed is within 48 hours for the first reply, not the finished quotation. The urgent telephone group uses the same four public direct business numbers as the named profiles; required fields remain name, email, message and privacy notice acknowledgement.
- The contact-email template is implemented in the separate language-specific Apps Script deployments. Keep the existing deployment endpoints, recipient routing, Script Properties and quote handling. The full Apps Script is not public repository content. A GitHub Pages deployment does not by itself deploy the receipt email.
- Tests use intercepted browser routes and mocked MailApp; no production test enquiry is required to verify the website behavior. Never submit to a live customer or claim inbox delivery from a send status.
