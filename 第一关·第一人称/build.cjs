// 基于这个独立目录生成离线文件，不读取、修改原游戏或发布目录。
const fs = require('node:fs');
const path = require('node:path');
const here = name => path.join(__dirname, name);
const read = name => fs.readFileSync(here(name),'utf8');
const name = '第十节车厢·第一人称.html';
const output = read('index.html')
  .replace('<link rel="stylesheet" href="carriage.css">', () => '<style>\n'+read('carriage.css')+'\n</style>')
  .replace(/<script src="([^"]+)"><\/script>/g, (_,src) => {
    let js = read(src);
    if (src==='vendor/build/three.min.js') js = '/*\n'+read('vendor/LICENSE')+'\n*/\n'+js;
    if (src==='audio.js') {
      const data = fs.readFileSync(here('twin.mp3')).toString('base64');
      js=js.replace("'twin.mp3'", () => "'data:audio/mpeg;base64,"+data+"'");
    }
    return '<script>\n'+js.replace(/<\/script/gi,'<\\/script')+'\n</script>';
  });
if (!output.includes('data:audio/mpeg;base64,') || /<script src=|href="carriage\.css"|twin\.mp3/.test(output)) {
  throw new Error('素材尚未全部嵌入。');
}
fs.writeFileSync(here(name),output);
console.log(name, (Buffer.byteLength(output)/1048576).toFixed(2)+' MiB');
