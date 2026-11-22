export const partnerDesigns = {
  socialpro: {name:"SOCIALPRO", logo:"socialpro.webp", action:"Solicitar representación"},
  melilla: {name:"Ciudad Autónoma de Melilla", logo:"melilla-institucional.webp", action:"Descubrir Melilla la Vieja"},
  nima: {name:"NIMA", logo:"nima.webp", action:"Ver impresión 3D"},
} as const;
export type PartnerDesign = keyof typeof partnerDesigns;
export function isPartnerDesign(value:string): value is PartnerDesign {
  return Object.hasOwn(partnerDesigns,value);
}
