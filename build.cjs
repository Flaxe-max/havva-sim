const fs=require('fs'),esbuild=require('esbuild')
const {outputFiles}=esbuild.buildSync({entryPoints:['src/main.js'],bundle:true,minify:true,write:false,target:'chrome110',loader:{'.glb':'base64','.jpg':'dataurl'},define:{DEBUG:process.argv.includes('--test')?'true':'false'}})
const font=kind=>fs.readFileSync('assets/barlow-condensed-latin'+kind+'-800-normal.woff2').toString('base64')
const img=name=>'data:image/jpeg;base64,'+fs.readFileSync('assets/'+name).toString('base64')
let html=fs.readFileSync('src/index.html','utf8').replace('<canvas id="world"></canvas>','<canvas id="world"></canvas>'+fs.readFileSync('src/overlay.html','utf8')).replace('<script>/*BUNDLE*/',()=>fs.readFileSync('src/interface.html','utf8')+'<script>/*BUNDLE*/').replace('EXTFONT',font('-ext')).replace('BASEFONT',font('')).replaceAll('KEYART_IMG',img('keyart.jpg')).replaceAll('HAVVA_IMG',img('portrait-havva.jpg')).replaceAll('IKBAL_IMG',img('portrait-ikbal.jpg')).replace('/*BUNDLE*/',()=>outputFiles[0].text.replaceAll('</script','<\\/script'))
html=html.replace('</body>',()=>'<template id="licenses">'+['Barlow','Three'].map(n=>fs.readFileSync('assets/'+n+'-LICENSE.txt','utf8').replaceAll('&','&amp;').replaceAll('<','&lt;')).join('\n')+'</template></body>')
fs.writeFileSync(process.argv.includes('--test')?'qa/test.html':'HavvaSimulator.html',html)

