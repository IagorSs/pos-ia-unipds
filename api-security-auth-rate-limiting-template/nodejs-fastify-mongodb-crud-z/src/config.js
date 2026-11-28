import { randomUUID } from 'node:crypto'

const randomName = randomUUID().slice(0, 4)

const dbUser = process.env.DB_USER
const dbPassword = process.env.DB_PASSWORD
const dbHost = process.env.DB_HOST
const dbPort = process.env.DB_PORT
const dbName = process.env.DB_NAME || `${randomName}-test`

const config = {
    dbName,
    collection: 'customers',
    dbURL: `mongodb://${dbUser}:${dbPassword}@${dbHost}:${dbPort}`
}

export const REQUESTS_PER_MINUTE = 90

export default config
