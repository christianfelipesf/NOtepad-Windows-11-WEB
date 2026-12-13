"use strict";
/* Codificação e quebras de linha, como o Windows 10 faz. */
function detectEncoding(buf){
  if(buf.length>=3&&buf[0]===0xEF&&buf[1]===0xBB&&buf[2]===0xBF)return {enc:"UTF-8 with BOM",strip:3};
  if(buf.length>=2&&buf[0]===0xFF&&buf[1]===0xFE)return {enc:"UTF-16 LE",strip:2};
  if(buf.length>=2&&buf[0]===0xFE&&buf[1]===0xFF)return {enc:"UTF-16 BE",strip:2};
  try{new TextDecoder("utf-8",{fatal:true}).decode(buf);return {enc:"UTF-8",strip:0};}
  catch(e){return {enc:"ANSI",strip:0};}
}
function decodeBuf(buf,info){
  var b=buf.slice(info.strip),i;
  if(info.enc==="UTF-16 LE")return new TextDecoder("utf-16le").decode(b);
  if(info.enc==="UTF-16 BE"){var le=new Uint8Array(b.length);for(i=0;i+1<b.length;i+=2){le[i]=b[i+1];le[i+1]=b[i];}return new TextDecoder("utf-16le").decode(le);}
  if(info.enc==="ANSI")return new TextDecoder("windows-1252").decode(b);
  return new TextDecoder("utf-8").decode(b);
}
function detectEol(text){
  var crlf=(text.match(/\r\n/g)||[]).length;
  var lone=(text.match(/\r(?!\n)/g)||[]).length;
  var lf=(text.match(/\n/g)||[]).length-crlf;
  if(crlf>=lf&&crlf>=lone)return "CRLF";
  if(lf>=crlf&&lf>=lone)return "LF";
  return "CR";
}
function toEol(text,eol){
  var u=text.replace(/\r\n|\r|\n/g,"\n");
  if(eol==="CRLF")return u.replace(/\n/g,"\r\n");
  if(eol==="CR")return u.replace(/\n/g,"\r");
  return u;
}
var _cp1252Rev=null;
function cp1252Rev(){
  if(_cp1252Rev)return _cp1252Rev;
  _cp1252Rev={};
  try{var d=new TextDecoder("windows-1252");for(var b=0x80;b<=0x9F;b++){var ch=d.decode(new Uint8Array([b]));if(ch&&ch!=="\uFFFD"&&ch.charCodeAt(0)!==b)_cp1252Rev[ch.codePointAt(0)]=b;}}catch(e){}
  return _cp1252Rev;
}
function encodeContent(text,enc){
  var i;
  if(enc==="UTF-8 with BOM"){var u=new TextEncoder().encode(text),o=new Uint8Array(u.length+3);o[0]=0xEF;o[1]=0xBB;o[2]=0xBF;o.set(u,3);return {bytes:o};}
  if(enc==="UTF-16 LE"){var a=new Uint8Array(2+text.length*2);a[0]=0xFF;a[1]=0xFE;for(i=0;i<text.length;i++){a[2+i*2]=text.charCodeAt(i)&255;a[2+i*2+1]=(text.charCodeAt(i)>>8)&255;}return {bytes:a};}
  if(enc==="UTF-16 BE"){var c=new Uint8Array(2+text.length*2);c[0]=0xFE;c[1]=0xFF;for(i=0;i<text.length;i++){c[2+i*2]=(text.charCodeAt(i)>>8)&255;c[2+i*2+1]=text.charCodeAt(i)&255;}return {bytes:c};}
  if(enc==="ANSI"){var out=[],lossy=false,rev=cp1252Rev();for(var ch of text){var cp=ch.codePointAt(0);if(rev[cp]!==undefined)out.push(rev[cp]);else if(cp>255||(cp>=0x80&&cp<=0x9F)){out.push(0x3F);lossy=true;}else out.push(cp);}return {bytes:new Uint8Array(out),lossy:lossy};}
  return {bytes:new TextEncoder().encode(text)};
}
