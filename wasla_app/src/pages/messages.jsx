import { DOCTOR } from '../fixtures.js'

export const SENDER = 'ne-pas-repondre@wasla.example'

export const subject = (message) => ({
  code: 'Votre code pour le Dr Souki',
  access: 'Le Dr Souki a ouvert votre dossier',
  emergency: 'Accès d’urgence à votre dossier, sans code',
  note: 'Une note a été ajoutée à votre dossier',
  closed: 'Votre dossier est refermé',
  review: 'L’accès d’urgence à votre dossier a été vérifié',
}[message.kind])

export const preview = (message) => ({
  code: `${DOCTOR.name}, ${DOCTOR.institution}, demande à consulter votre dossier.`,
  access: 'Vous lui avez donné votre code. Vous pouvez retirer cet accès.',
  emergency: 'L’établissement vérifiera cet accès.',
  note: 'Vous pouvez la lire dans « Mon dossier ».',
  closed: 'Plus personne ne consulte vos informations.',
  review: 'L’établissement a examiné la justification du médecin.',
}[message.kind])

export const CODE_STATUS = {
  used: 'Ce code a servi une fois. Il ne peut plus ouvrir votre dossier.',
  replaced: 'Un code plus récent a remplacé celui-ci.',
  expired: 'Ce code a expiré.',
  declined: 'Vous avez refusé cette demande.',
  cancelled: 'Le médecin a annulé cette demande.',
  blocked: 'Trois codes incorrects ont été saisis. Cette demande est bloquée.',
}
