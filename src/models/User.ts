import { Table, Column, DataType, HasMany, BelongsTo, ForeignKey, Model, AllowNull } from "sequelize-typescript";
import Budget from "./Budget";

@Table({
    tableName: 'users'
})
class User extends Model {
    @Column({
        type: DataType.STRING(50),
        allowNull: false
    })
    declare username: string;

    @Column({
        type: DataType.STRING(60),
        allowNull: false
    })
    declare password: string;

    @Column({
        type: DataType.STRING(50),
        allowNull: false
    })
    declare email: string

    @Column({
        type: DataType.STRING(50)
    })
    declare token: string

    @Column({
        type: DataType.BOOLEAN
    })
    declare confirmed: boolean

     @HasMany(() => Budget, {
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
    })
    declare expenses: Budget[];
}
export default User;
