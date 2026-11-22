export const startersPerTeam = 5;
export function rosterDescription(bench:number) {
  return `entre ${startersPerTeam} y ${startersPerTeam+bench} jugadores (${startersPerTeam} titulares y hasta ${bench} suplentes)`;
}
export function renderRosterRule(body:string,bench:number){
  return body.replaceAll("{{plantilla}}",rosterDescription(bench));
}
