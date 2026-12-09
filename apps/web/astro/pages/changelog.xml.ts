import type { APIRoute } from 'astro'
import { changelogFeedEndpoint as module } from '../../src/reference/endpoints/changelogFeed'
import { renderEndpoint } from '../lib/endpoint'

export const GET: APIRoute = () => renderEndpoint(module, {}, undefined)
