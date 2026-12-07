/** `.well-known/security.txt`: a dot directory is not a page directory, so its name is a param. */
import type { APIRoute } from 'astro'
import { securityTxtEndpoint as module } from '../../../src/reference/endpoints/securityTxt'
import { renderEndpoint } from '../../lib/endpoint'

export const getStaticPaths = () => [{ params: { wellKnown: '.well-known' } }]
export const GET: APIRoute = () => renderEndpoint(module, {}, undefined)
