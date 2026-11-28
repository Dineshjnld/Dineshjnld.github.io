import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFile, writeFile } from "node:fs/promises";

const projects = [
  { href: "#classifier", title: "Banking log classifier", field: "Production engineering", result: "About 85% fewer LLM calls", art: "routing" },
  { href: "#deltasan", title: "DeltaSAN", field: "Multi-agent systems", result: "Top 100 at BUILDERS 2026", art: "network" },
  { href: "#document-research", title: "Document forensics", field: "Computer vision", result: "93.02% research accuracy", art: "scan" }
];

function ProjectCover({ project }) {
  return <a className={"cover " + project.art} href={project.href}>
    <div className="cover-art" aria-hidden="true">
      {Array.from({length: 11}, (_, i) => <i key={i} style={{"--i": i}} />)}
    </div>
    <div className="cover-copy">
      <small>{project.field}</small>
      <h3>{project.title}</h3>
      <span>{project.result}</span>
    </div>
    <span className="cover-arrow" aria-hidden="true">↘</span>
  </a>;
}

function Landing() {
  return <>
    <section id="top" className="masthead" aria-labelledby="intro-title">
      <div className="mast-copy">
        <p className="mast-role">AI engineer <span> / </span> Hyderabad, India</p>
        <h1 id="intro-title">Dinesh<span>.</span></h1>
        <p className="mast-bio">I’m Jonnalagadda Dinesh. I build AI systems for banking operations and public services, from batch-log classification to Telugu voice interfaces.</p>
        <div className="mast-actions"><a href="#selected">Selected work <span aria-hidden="true">↓</span></a><a href="#experience">Experience</a><a href="/universe/play/">Play Dinesh Universe</a></div>
      </div>
      <figure className="sculpture studio-object" aria-label="Interactive cobalt trefoil sculpture">
        <div className="sculpture-fallback" aria-hidden="true"></div>
        <canvas aria-hidden="true"></canvas>
        <button className="motion-control" type="button" hidden>Pause motion</button>
      </figure>
    </section>
    <section className="selected" id="selected" aria-labelledby="selected-title">
      <div className="selected-head"><h2 id="selected-title">Selected work</h2><a href="#work">All projects <span aria-hidden="true">↓</span></a></div>
      <div className="covers">{projects.map(project => <ProjectCover key={project.href} project={project} />)}</div>
    </section>
  </>;
}

const template = await readFile(new URL("./page.html", import.meta.url), "utf8");
await writeFile(new URL("../index.html", import.meta.url), template.replace("<!-- render:landing -->", renderToStaticMarkup(<Landing />)));
