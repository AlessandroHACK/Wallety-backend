import { Sequelize } from "sequelize-typescript"
import colors from "colors"
import {exit} from "node:process"
import dotenv from "dotenv"

dotenv.config()
export const db = new Sequelize( process.env.DATABASE_URL , {
    models: [__dirname + '/../models/**/*' ],
    logging: false,
    dialectOptions: {
        ssl: process.env.NODE_ENV === 'production' ? { require: false } : false
    }
})