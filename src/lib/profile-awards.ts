export type Career = {played:number; events:number; games:number; anniversary:boolean};
export function careerAwards(c:Career) {
  const tracks = [
    {key:"torneos", name:"Participación", unit:"torneos", value:c.events, steps:[[1,"Debut en el circuito"],[11,"Once torneos"],[50,"Circuito de plata"],[100,"Circuito de oro"]]},
    {key:"series", name:"Experiencia", unit:"partidos", value:c.played, steps:[[5,"Primer quinteto"],[11,"Once series"],[50,"Medio centenar"],[100,"Centenario"]]},
    {key:"juegos", name:"Versatilidad", unit:"juegos", value:c.games, steps:[[2,"Doble circuito"],[3,"Multijuego"]]},
    {key:"años", name:"Antigüedad", unit:"año", value:Number(c.anniversary), steps:[[1,"Veteranía"]]},
  ] as const;
  return tracks.flatMap(t => t.steps.map(([target,title]) => ({
    id:t.key+"-"+target, track:t.key, name:t.name, unit:t.unit, title, target, value:t.value, unlocked:t.value>=target,
  })));
}
