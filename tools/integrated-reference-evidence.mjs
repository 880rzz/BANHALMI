/** Extract evidence from its own public project card rather than from the former appendix. */
export function referenceEvidenceCard(html,attr,value){
 const needle=attr+'="'+value+'"';
 const at=html.indexOf(needle);
 if(at<0)return '';
 const start=html.lastIndexOf('<article ',at),end=html.indexOf('</article>',at);
 return start<0||end<0?'':html.slice(start,end+10);
}
