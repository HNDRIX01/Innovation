// The only two messages this server can send. The page never supplies text,
// so the server cannot be used to send anything else.

// Without accents outside the basic SMS alphabet, and within 160 characters:
// otherwise the operator bills several SMS.
export const smsText = (code) =>
  `Wasla: le Dr Souki (Urgences, CHU de Tunis) demande à ouvrir votre dossier. Code: ${code}, valable 5 min. Pas d'accord? Ne le donnez pas. Démo étudiante.`

export const mailContent = (code) => ({
  subject: 'Votre code pour le Dr Souki (démo Wasla)',
  text: [
    'Bonjour,', '',
    'Le Dr Souki (Urgences, CHU de Tunis) demande à consulter votre dossier.', '',
    `Votre code : ${code}`, 'Valable 5 minutes. Dites-le au médecin si vous êtes d’accord. Sinon, ne le donnez pas.', '',
    'Message envoyé pendant la démonstration d’un projet étudiant. Le médecin, l’hôpital et le dossier sont fictifs.',
  ].join('\n'),
  html: `<!doctype html><html lang="fr"><body style="margin:0;padding:24px;background:#f3f7fb;font-family:Segoe UI,Arial,sans-serif;color:#122c46">
<div style="max-width:480px;margin:auto;background:#fff;border:1px solid #122c46;border-radius:14px;padding:28px">
<p style="margin:0 0 18px;font-size:22px;font-weight:800">Wasla<span style="color:#2864b5">.</span></p>
<p>Bonjour,</p><p>Le <b>Dr Souki</b> (Urgences, CHU de Tunis) demande à consulter votre dossier.</p>
<div style="background:#e2eefc;border-radius:10px;padding:16px 20px;margin:18px 0">Votre code<div style="font-size:38px;font-weight:800;letter-spacing:5px;color:#1e4f93">${code}</div>Valable 5 minutes.</div>
<p>Dites-le au médecin si vous êtes d’accord. Sinon, ne le donnez pas.</p>
<p style="font-size:13px;color:#4c6379">Message envoyé pendant la démonstration d’un projet étudiant. Le médecin, l’hôpital et le dossier sont fictifs.</p>
</div></body></html>`,
})
