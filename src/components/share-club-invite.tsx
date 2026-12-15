"use client";
import { useState } from "react";
export function ShareClubInvite({
  token,
  email,
  club,
}: {
  token: string;
  email: string | null;
  club: string;
}) {
  const [feedback, setFeedback] = useState("");
  const path = "/alta?invite=" + encodeURIComponent(token);
  function url() {
    return new URL(path, window.location.origin).href;
  }
  return (
    <div className="demo-actions">
      {email && (
        <button
          type="button"
          className="link"
          onClick={() => {
            const body =
              "El club " +
              club +
              " te invita a su plantilla de FASE1. Activa tu cuenta con este correo en " +
              url() +
              ". Si ya tienes cuenta, entra en Mi equipo y usa el código " +
              token +
              ". Caduca en siete días.";
            window.location.href =
              "mailto:" +
              encodeURIComponent(email) +
              "?subject=" +
              encodeURIComponent("Invitación de " + club + " a FASE1") +
              "&body=" +
              encodeURIComponent(body);
          }}
        >
          Preparar correo
        </button>
      )}
      <button
        type="button"
        className="link"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(email ? url() : token);
            setFeedback("Copiado.");
          } catch {
            setFeedback(email ? url() : token);
          }
        }}
      >
        {email ? "Copiar enlace" : "Copiar código"}
      </button>
      {email && <button type="button" className="link" onClick={async()=>{try{await navigator.clipboard.writeText(token);setFeedback("Código copiado.");}catch{setFeedback(token);}}}>Copiar código</button>}
      <span role="status">{feedback}</span>
    </div>
  );
}
