"use strict";
/* Leitor Markdown enxuto, sem dependências (prévia de .md). */
function mdSafeUrl(u){
  var t=String(u).replace(/&amp;/g,"&").replace(/[\u0000-\u0020\u007f-\u009f]+/g,"");
  var m=t.match(/^([a-z][a-z0-9+.\-]*):/i);
  if(!m)return u;
  var p=m[1].toLowerCase();
  if(p==="http"||p==="https"||p==="mailto"||p==="tel"||p==="blob")return u;
  if(p==="data"&&/^data:(image\/(png|jpe?g|gif|webp|bmp|avif|x-icon)|application\/pdf|application\/zip|application\/json|audio\/|video\/|text\/(plain|markdown|csv))/i.test(t))return u;
  return "#";
}
function mdInline(s){
  var tok=[];
  function hold(h){tok.push(h);return "\u0000"+(tok.length-1)+"\u0000";}
  s=esc(String(s).replace(/\u0000/g,""));
  /* código, imagens e links viram marcadores: o realce não mexe dentro deles */
  s=s.replace(/`([^`]+)`/g,function(m,c){return hold("<code>"+c+"</code>");});
  s=s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g,function(m,a,u){return hold("<img alt='"+a+"' src='"+mdSafeUrl(u)+"'>");});
  s=s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,function(m,t,u){u=mdSafeUrl(u);return hold(u.indexOf("data:")===0?"<a href='"+u+"' download='"+t+"' target='_blank' rel='noopener noreferrer'>"+t+"</a>":"<a href='"+u+"' target='_blank' rel='noopener noreferrer'>"+t+"</a>");});
  s=s.replace(/\*\*([^*]+)\*\*/g,"<strong>$1</strong>");
  s=s.replace(/__([^_]+)__/g,"<strong>$1</strong>");
  s=s.replace(/\*([^*]+)\*/g,"<em>$1</em>");
  s=s.replace(/(^|\W)_([^_]+)_(\W|$)/g,"$1<em>$2</em>$3");
  s=s.replace(/~~([^~]+)~~/g,"<del>$1</del>");
  return s.replace(/\u0000(\d+)\u0000/g,function(m,i){return tok[+i];});
}
function mdCells(line){
  var t=line.trim();
  if(t.charAt(0)==="|")t=t.slice(1);
  if(t.charAt(t.length-1)==="|"&&t.charAt(t.length-2)!=="\\")t=t.slice(0,-1);
  return t.split("|").map(function(c){return mdInline(c.trim());});
}
function mdRender(src){
  var lines=src.replace(/\r\n?/g,"\n").split("\n"),html=[],i=0,n=lines.length;
  function isFence(l){return /^```/.test(l);}
  while(i<n){
    var l=lines[i];
    if(isFence(l)){var lang=l.slice(3).trim(),buf=[];i++;while(i<n&&!isFence(lines[i])){buf.push(lines[i]);i++;}i++;html.push("<pre><code>"+esc(buf.join("\n"))+"</code></pre>");continue;}
    var h=l.match(/^(#{1,6})\s+(.*)/);
    if(h){var lv=h[1].length;html.push("<h"+lv+">"+mdInline(h[2])+"</h"+lv+">");i++;continue;}
    if(/^\s*---+\s*$/.test(l)){html.push("<hr>");i++;continue;}
    var bq=l.match(/^\s*>\s?(.*)/);
    if(bq){var q=[];while(i<n){var m=lines[i].match(/^\s*>\s?(.*)/);if(!m)break;q.push(m[1]);i++;}html.push("<blockquote>"+q.map(mdInline).join("<br>")+"</blockquote>");continue;}
    if(/^\s*\|.*\|\s*$/.test(l)&&i+1<n&&/^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i+1])){
      var heads=mdCells(l);
      i+=2;var rows=[];
      while(i<n&&/^\s*\|.*\|\s*$/.test(lines[i])){rows.push(mdCells(lines[i]));i++;}
      html.push("<table><tr><th>"+heads.join("</th><th>")+"</th></tr>"+rows.map(function(r){return "<tr><td>"+r.join("</td><td>")+"</td></tr>";}).join("")+"</table>");continue;}
    var li=l.match(/^\s*([-*+]|\d+[.)])\s+(.*)/);
    if(li){var items=[],ordered=/\d/.test(li[1]);
      while(i<n){var lm=lines[i].match(/^\s*([-*+]|\d+[.)])\s+(.*)/);if(!lm)break;
        var task=lm[2].match(/^\[([ xX])\]\s+(.*)/);
        items.push(task?("<input type='checkbox' disabled"+(task[1].toLowerCase()==="x"?" checked":"")+"> "+mdInline(task[2])):mdInline(lm[2]));i++;}
      html.push((ordered?"<ol>":"<ul>")+items.map(function(x){return "<li>"+x+"</li>";}).join("")+(ordered?"</ol>":"</ul>"));continue;}
    if(l.trim()===""){i++;continue;}
    var para=[l];i++;
    while(i<n&&lines[i].trim()!==""&&!/^(#{1,6}\s|```|\s*([-*+]|\d+[.)])\s|\s*>|\s*\|.*\|\s*$)/.test(lines[i])){para.push(lines[i]);i++;}
    html.push("<p>"+para.map(mdInline).join("<br>")+"</p>");
  }
  return html.join("\n")||"<p><em>(vazio)</em></p>";
}
function isMarkdownFile(name){return /\.(md|markdown|mdown?)$/i.test(String(name||"").trim());}
