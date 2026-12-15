export const previewDatabase = "pglite:./.data/creator-cup";
export function isCreatorDemo() {
  return (
    process.env.FASE1_CREATOR_DEMO === "1" &&
    process.env.DATABASE_URL === previewDatabase
  );
}
export const previewRoles = {
  coachFaro:{email:"faro.coach@copa.test",next:"/cuenta",label:"OXY_Faro · coach de Oxygen"},
  coachNorte:{email:"norte.coach@copa.test",next:"/cuenta",label:"OXY_Norte · relevo técnico"},
  guardiaQA:{email:"guardia.qa@copa.test",next:"/admin/soporte",label:"Organización · puesto de guardia de prueba"},
  organizacion: {
    email: "organizacion@copa.test",
    next: "/admin/solicitudes",
    label: "Organización",
  },
  rivalMelillaCs:{email:"melilla.cs@copa.test",next:"/counter-strike-2/torneos/gsl-semanal?vista=cuadro",label:"Capitanía Melilla · CS2"},
  korvaxJugador: {email:"rift@copa.test",next:"/cuenta",label:"KVX_Rift · KORVAX"},
  melillaJugador: {email:"echo@copa.test",next:"/cuenta",label:"MT_Echo · Melilla Titans"},
  rivalAtlasVal: {email:"atlas.val@copa.test",next:"/equipo",label:"Capitanía Atlas Five · VALORANT"},
  rivalKorvaxVal: {email:"korvax.val@copa.test",next:"/equipo",label:"Capitanía KORVAX · VALORANT"},
  rivalMelillaVal: {email:"melilla.val@copa.test",next:"/equipo",label:"Capitanía Melilla · VALORANT"},
  capitanValorant: {email:"val.capitania@copa.test",next:"/equipo",label:"Capitana de Oxygen · VALORANT"},
  oxygenLol: {email:"oxygen.lol@copa.test",next:"/cuenta",label:"Capitanía de Oxygen · LoL"},
  brisaResponsable: {email:"club@brisa.copa.test",next:"/equipo",label:"Responsable · Brisa Esports (LoL)"},
  brisaCapitan: {email:"vela@brisa.copa.test",next:"/equipo",label:"Brisa_Vela · Brisa Esports"},
  capitanLol: {email:"lol.capitania@copa.test",next:"/equipo",label:"Capitán de Melilla · LoL"},
  vigilia: {email:"vigilia@copa.test",next:"/valorant/torneos/masters-medianoche?vista=cuadro",label:"Capitanía de Vigilia Norte"},
  senda: {email:"senda@copa.test",next:"/valorant/torneos/masters-medianoche?vista=cuadro",label:"Capitanía de Senda Polar"},
  academia: {
    email: "academia@copa.test",
    next: "/equipo",
    label: "Capitana de Atlas Academy",
  },
  capitan: {
    email: "korvax@copa.test",
    next: "/equipo",
    label: "Capitán de KORVAX",
  },
  canal: { email: "pulso@copa.test", next: "/creadores", label: "Pulso Live" },
  creadora: { email: "vega@copa.test", next: "/creadores", label: "Vega Live" },
} as const;
export const previewPassword = "CopaLocal2026!";
export const copaPath = "/counter-strike-2/torneos/copa-orbita";
