import { Module } from '@nestjs/common'
import { TodoController } from './todo/todo.controller'

@Module({ imports: [], controllers: [TodoController] })
export class AppModule {}
