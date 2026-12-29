import type { Node, Edge } from "@/lib/labs/model";
import { useId } from "react";

export function NetworkDiagram({nodes,edges}:{nodes:Node[];edges:Edge[]}) {
  const marker = useId().replace(/:/g,"");
  const byId=new Map(nodes.map(n=>[n.id,n]));
  const stroke={idle:"#b7c8c1",flow:"#1e8a64",blocked:"#ad7c3a",failed:"#cb5555"};
  return <svg className="network-diagram" viewBox="0 0 600 320" role="img" aria-label="Schéma des équipements et liens">
    <defs><marker id={marker} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#1e8a64"/></marker></defs>
    {edges.map((edge,i)=>{
      const a=byId.get(edge.from),b=byId.get(edge.to);
      if(!a||!b)return null;
      const startX=a.kind==="bus"?b.x:a.x, endX=b.kind==="bus"?a.x:b.x;
      const dx=endX-startX,dy=b.y-a.y,length=Math.hypot(dx,dy);
      if(!length)return null;
      const ux=dx/length,uy=dy/length;
      const inset=Math.min(length/2-2,Math.min(55/Math.abs(ux),36/Math.abs(uy))+5);
      const ia=a.kind==="bus"?7:inset, ib=b.kind==="bus"?7:inset;
      const x1=startX+dx/length*ia,y1=a.y+dy/length*ia,x2=endX-dx/length*ib,y2=b.y-dy/length*ib;
      return <g key={i}><line x1={x1} y1={y1} x2={x2} y2={y2} stroke={stroke[edge.state]} strokeWidth={edge.state==="flow"?4:2.5} strokeDasharray={edge.state==="blocked"||edge.state==="failed"?"7 6":undefined} markerEnd={edge.state==="flow"?"url(#"+marker+")":undefined}/>{edge.state==="failed"&&<text x={(x1+x2)/2} y={(y1+y2)/2+5} textAnchor="middle" fill="#a12424" fontSize="20" fontWeight="bold">×</text>}</g>;
    })}
    {nodes.map(node=>node.kind==="bus"?<g key={node.id} transform={`translate(${node.x},${node.y})`}><rect x="-235" y="-5" width="470" height="10" rx="5" fill={node.failed?"#cb5555":edges.some(e=>e.state==="flow")?"#1e8a64":"#90aa9e"}/><text y="27" fontSize="14" fontWeight="700" textAnchor="middle" fill="#172c2b">{node.label}</text></g>:<g key={node.id} transform={`translate(${node.x},${node.y})`} opacity={node.failed ? 0.45 : 1}>
      <rect x="-55" y="-36" width="110" height="72" rx="12" fill={node.failed?"#ffe5e1":node.kind==="switch"||node.kind==="hub"?"#e3f0e6":"white"} stroke={node.failed?"#c54848":"#8fb7a6"} strokeWidth="1.5"/>
      {node.kind==="pc"||node.kind==="server"?<g fill="none" stroke="#246c56" strokeWidth="2"><rect x="-15" y="-27" width="30" height="21" rx="3"/><path d="M0 -6 V0 M-10 0H10"/></g>:<g fill="none" stroke="#246c56" strokeWidth="2"><rect x="-21" y="-25" width="42" height="19" rx="3"/>{[-14,-5,4,13].map(x=><path key={x} d={`M${x} -18 v5`}/>)}</g>}
      <text y="14" fontSize="14" fontWeight="700" textAnchor="middle" fill="#172c2b">{node.label}</text>
      {node.detail&&<text y="28" fontSize="10" fontWeight="600" textAnchor="middle" fill="#55706a">{node.detail}</text>}
    </g>)}
  </svg>;
}
