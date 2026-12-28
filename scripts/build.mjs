import {createHash} from 'node:crypto';
import {mkdir,readdir,readFile,writeFile,copyFile,stat,rm,lstat} from 'node:fs/promises';
import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),out=path.join(root,'dist');
// Only the explicit static output is replaced; never copy the repository root wholesale.
if(out!==path.resolve(root,'dist')||path.dirname(out)!==root)throw Error('Invalid build destination');
try{if((await lstat(out)).isSymbolicLink())throw Error('Output must not be a symlink');await rm(out,{recursive:true});}catch(e){if(e.code!=='ENOENT')throw e;}
await mkdir(out,{recursive:true});
const pages=['index.html','studio.html','studio-accessibility.html','studio-portfolio.html','margincommand.html','margincommand_pilot_links_live.html','founderrelease.html','capabilities.html','capability-statement.pdf','robots.txt','sitemap.xml','vetops-logo.png','vetops-shield.png','founder-bbq-1.jpg','founder-bbq-2.jpg'];
for(const name of pages)await copyFile(path.join(root,name),path.join(out,name));
const allowed=new Set(['.mp3','.ttf','.woff','.woff2','.css','.js','.png','.jpg','.jpeg','.webp','.svg','.mp4','.glb','.hdr','.wasm','.txt','.ico','.bin']);let count=pages.length;
async function copyAssets(dir){for(const e of await readdir(dir,{withFileTypes:true})){if(e.isSymbolicLink())throw Error('Symlink in public assets');const p=path.join(dir,e.name);if(e.isDirectory()){await copyAssets(p);continue;}if(e.name==='README.md'&&p.includes(path.sep+'vendor'+path.sep))continue;if(e.name!=='LICENSE'&&!allowed.has(path.extname(p)))throw Error('Unexpected public file: '+p);if((await stat(p)).size>25*1024*1024)throw Error('Pages asset exceeds 25 MiB: '+p);const relative=path.relative(root,p),target=path.join(out,relative);await mkdir(path.dirname(target),{recursive:true});await copyFile(p,target);count++;}}
await copyAssets(path.join(root,'assets'));
// Publish only the director and a byte-verified assembly of the two film parts.
const studioDir=path.join(out,'assets/after-hours/w19');
async function studioFile(name, sources, digest) {
  const chunks=[];
  for(const source of sources) {
    const file=path.join(root,'studio-media/w19',source);
    if(!(await lstat(file)).isFile())throw Error('Invalid Studio source '+source);
    chunks.push(await readFile(file));
  }
  const data=Buffer.concat(chunks);
  if(data.length>25*1024*1024 || createHash('sha256').update(data).digest('hex')!==digest)
    throw Error('Unexpected Studio content for '+name);
  await writeFile(path.join(studioDir,name),data,{flag:'wx'});
  count++;
}
await studioFile('suite-film.bin',['suite-film.bin.00','suite-film.bin.01'],'cdb560b981a1116e4b398d7634e65de8b8fe91c7b62a06dac5e7da0c8e4de4c2');
await studioFile('director.html',['director.html'],'e92f7baff19e7948469fa3e98e736777797a3b74ac987c85724cfc1a04aa4d2f');
// Explicit fallback configuration until the separate, secured email Worker is activated.
await mkdir(path.join(out,'api/studio-request'),{recursive:true});
await writeFile(path.join(out,'api/studio-request/config.json'),JSON.stringify({mode:'unavailable'}));
await writeFile(path.join(out,'_redirects'),'/api/studio-request/config /api/studio-request/config.json 200\n');
await copyFile(path.join(root,'_headers'),path.join(out,'_headers'));
console.log(`Built ${count} public files. Private sources, server code, tests and docs excluded.`);
