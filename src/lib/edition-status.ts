export function editionStatus(t:{status:string;registrationClosesAt:Date;registered:number;slots:number},now:number){
  if(t.status==="registration")return +t.registrationClosesAt>=now && t.registered<t.slots?"Inscripción abierta":"Inscripción cerrada";
  if(t.status==="live")return "En juego";
  if(t.status==="checkin")return "Check-in";
  return "Finalizado";
}
