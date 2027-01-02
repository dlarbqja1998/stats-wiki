import {readFileSync, mkdirSync, writeFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {resolve} from "node:path";

const root=fileURLToPath(new URL("../",import.meta.url));
const read=name=>readFileSync(resolve(root,"docs",name),"utf8");
const code=[];
const html=read("index.html")
  .replaceAll("logo.svg", "data:image/svg+xml;base64,"+Buffer.from(read("logo.svg")).toString("base64"))
  .replace(/<link rel="stylesheet" href="([a-z]+\.css)">/g,(_,file)=>"<style>"+read(file)+"</style>")
  .replace(/<script defer src="([a-z]+\.js)"><\/script>/g,(_,file)=>{
    code.push("<script>"+read(file).replace(/<\/script/gi,"<\\/script")+"</script>");
    return "";
  })
  .replace("</body>",()=>code.join("\n")+"\n</body>");
mkdirSync(resolve(root,"release"),{recursive:true});
writeFileSync(resolve(root,"release","통계위키.html"),html+"\n<!--\n"+read("lucide-LICENSE.txt")+"\n-->\n");
console.log("Saved release/통계위키.html");
