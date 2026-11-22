export function operatorFields(){
  return [["Denominación legal",process.env.FASE1_LEGAL_NAME],["NIF",process.env.FASE1_LEGAL_NIF],
    ["Domicilio",process.env.FASE1_LEGAL_ADDRESS],["Buzón de derechos",process.env.FASE1_PRIVACY_EMAIL],
    ["Última actualización",process.env.FASE1_LEGAL_UPDATED]].map(([label,value])=>({label:label!,value:value?.trim()}));
}
