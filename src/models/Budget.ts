import { Table, Column, DataType, HasMany, BelongsTo, ForeignKey, Model, AllowNull } from "sequelize-typescript";
import Expense from "./Expense";
import User from "./User";

@Table({
    tableName: 'budgets'
})
class Budget extends Model {
    @Column({
        type: DataType.STRING(100),
        allowNull: false 
    })
    declare name: string

    @Column({
        type: DataType.DECIMAL
    })
    declare amount: number

    @HasMany(() => Expense, {
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
    })
    declare expenses: Expense[]

    @ForeignKey(() => User)
    declare userId: number

    @BelongsTo(() => User )
    declare user: User
}

export default Budget;