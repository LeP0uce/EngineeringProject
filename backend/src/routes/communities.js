import { Router } from 'express'
import { z } from 'zod'
import { HttpError } from '../http/errors.js'
import { isUuid, parseBody } from '../http/validate.js'
import { presentSend, sendCommunity } from '../integrations/send-community.js'

const sendSchema = z.object({ integrationId: z.uuid('identifiant invalide') })

export const communitiesRouter = Router()

// 201 même si l'outil a refusé : l'envoi est créé dans l'historique, son résultat est dans « status ».
communitiesRouter.post('/:id/sends', async (req, res) => {
  if (!isUuid(req.params.id)) throw new HttpError(404, 'COMMUNITY_NOT_FOUND', 'Communauté introuvable.')
  const { integrationId } = parseBody(sendSchema, req.body)
  res.status(201).json(presentSend(await sendCommunity(req.params.id, integrationId)))
})
