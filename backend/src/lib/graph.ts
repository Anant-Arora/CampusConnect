/** Personalized propagation over skill nodes and collaborative item edges. */
export type Item = {id:string; skills:string[]; savedBy:{userId:string}[]};
const normalize = (s:string) => s.trim().normalize("NFKC").toLowerCase();
const tags = (skills:string[]) => [...new Set(skills.map(normalize).filter(Boolean))].slice(0,32);

export function rank(items:Item[], skills:string[], viewer:string) {
  const graph = new Map<string, Map<string, number>>();
  const prior = new Map<string, number>();
  const linked = new Map<string,string[]>();
  const connections = new Map<string, number>();
  const known = new Set(tags(skills));
  const edge = (a:string,b:string,w:number) => {
    for (const [s,t] of [[a,b],[b,a]]) {
      if (!graph.has(s)) graph.set(s,new Map());
      graph.get(s)!.set(t,w);
    }
  };
  for (const item of items) {
    const node = "i:"+item.id;
    for (const tag of tags(item.skills)) {
      edge(node,"s:"+tag,1);
      if (known.has(tag)) prior.set("s:"+tag,1);
    }
    for (const {userId} of item.savedBy) {
      if (userId === viewer) { prior.set(node,2); continue; }
      if (!linked.has(userId)) linked.set(userId,[]);
      const list = linked.get(userId)!;
      if (list.length < 25 && !list.includes(node)) list.push(node);
    }
  }
  for (const nodes of linked.values()) {
    for (let i=0;i<nodes.length;i++) for (const other of nodes.slice(i+1)) {
      const key = JSON.stringify([nodes[i],other]);
      connections.set(key,(connections.get(key)??0)+1);
    }
  }
  for (const [pair,n] of connections) {
    if (n >= 3) {
      const [a,b] = JSON.parse(pair);
      edge(a,b,Math.log1p(n));
    }
  }
  const sum = [...prior.values()].reduce((a,b)=>a+b,0);
  prior.forEach((v,k)=>prior.set(k,v/sum));
  let state = new Map(prior);
  for(let step=0;step<30;step++) {
    const next = new Map<string,number>();
    let restart = .25;
    for(const [node,weight] of state) {
      const links = graph.get(node);
      if(!links?.size) { restart+=.75*weight; continue; }
      const total = [...links.values()].reduce((a,b)=>a+b,0);
      links.forEach((v,k)=>next.set(k,(next.get(k)??0)+.75*weight*v/total));
    }
    prior.forEach((v,k)=>next.set(k,(next.get(k)??0)+restart*v));
    state=next;
  }
  return items.map((item,index)=>({
    index, score:state.get("i:"+item.id)??0,
    matches:tags(item.skills).filter(t=>known.has(t))
  })).filter(row=>!items[row.index].savedBy.some(s=>s.userId===viewer))
    .sort((a,b)=>b.score-a.score || a.index-b.index);
}
