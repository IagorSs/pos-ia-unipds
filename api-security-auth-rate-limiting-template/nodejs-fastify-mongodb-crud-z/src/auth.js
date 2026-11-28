import { randomUUID } from 'node:crypto'
import { REQUESTS_PER_MINUTE } from './config.js'

export const authUsers = [{
    username: 'erickwendel',
    password: '123123',
    role: 'admin',
},
{
    username: 'ananeri',
    password: '1234',
    role: 'member'
}]

export const JWT_SECRET = process.env.JWT_SECRET
export const ADMIN_SUPER_SECRET = process.env.ADMIN_SUPER_SECRET
// TODO save on DB
const issueServiceTokens = new Map()

export const rateLimitOptions = {
    max: REQUESTS_PER_MINUTE,
    timeWindow: '1 minute',
    keyGenerator: (request) => request.headers?.authorization ?? request.headers?.['x-service-token'] ?? request.ip
}

export function initAuthRoute(fastify) {
    fastify.addHook('onRequest', async (request, reply) => {
        const publicRoutes = [
            '/v1/health',
            '/v1/auth/login',
            '/v1/auth/service-token'
        ]

        if (publicRoutes.includes(request.originalUrl)) return;
        
        const serviceToken = request.headers?.['x-service-token'];
        const serviceUser = issueServiceTokens.get(serviceToken);

        if(serviceUser) {
            request.user = serviceUser
            return;
        }

        try {
            await request.jwtVerify();
        } catch (error) {
            console.error('[onRequest]', error)
            return reply.code(401).send({ status: "Unauthorized" });
        }
    })

    fastify.post('/v1/auth/login', {
        schema: {
            body: {
                type: 'object',
                required: ['username', 'password'],
                properties: {
                    username: { type: 'string' },
                    password: { type: 'string' }
                }
            },
            response: {
                200: {
                    type: 'object',
                    properties: {
                        token: { type: 'string' },
                    },
                },
                401: {
                    type: 'object',
                    properties: {
                        message: { type: 'string' }
                    }
                }
            }
        }
    }, async (request, reply) => {
        const { username, password } = request.body
        const user = authUsers.find(
            u =>
                u.username.toLowerCase() === username.toLowerCase() &&
                u.password === password
        )

        if(!user) {
            return reply.code(401).send({ message: 'Invalid credentials'})
        }

        const token = fastify.jwt.sign({ username, role: user.role })

        return reply.send({ token })
    })

    fastify.post('/v1/auth/service-token', {
        schema: {
            body: {
                type: 'object',
                required: ['username', 'password', 'adminSuperSecret'],
                properties: {
                    username: { type: 'string' },
                    password: { type: 'string' },
                    adminSuperSecret: { type: 'string'}
                }
            },
            response: {
                200: {
                    type: 'object',
                    properties: {
                        role: { type: 'string' },
                        serviceToken: { type: 'string' },
                    },
                },
                401: {
                    type: 'object',
                    properties: {
                        message: { type: 'string' }
                    }
                }
            }
        }
    }, async (request, reply) => {
        const { username, password, adminSuperSecret } = request.body

        if(adminSuperSecret !== ADMIN_SUPER_SECRET) {
            return reply.code(401).send({ message: 'Invalid adminSuperSecret'})
        }

        const user = authUsers.find(
            u =>
                u.username.toLowerCase() === username.toLowerCase() &&
                u.password === password
        )

        if(!user) {
            return reply.code(401).send({ message: 'Invalid credentials'})
        }

        const serviceToken = randomUUID()
        issueServiceTokens.set(serviceToken, {username: user.username, role: user.role })
        return reply.send({ serviceToken, role: user.role })
    })
}

export function requireRole(role) {
    return async function (request, reply) {
        if (request.user.role === role) return

        return reply.code(403).send({
            message: 'Forbidden: insufficient permissions'
        })
    }
}
