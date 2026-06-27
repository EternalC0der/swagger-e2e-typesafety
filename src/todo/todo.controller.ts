import { Controller, Get, HttpStatus, Param } from '@nestjs/common'
import { arraySchema, SwaggerDocumentation } from '../swagger-util'
import { TodoReadModel } from './todo-readmodel'
import { ApiExtraModels } from '@nestjs/swagger'

@Controller()
export class TodoController {
  @SwaggerDocumentation(
    { model: TodoReadModel, statusCode: HttpStatus.OK, success: true, description: 'Create a new branch conversation' },
    ApiExtraModels(TodoReadModel)
  )
  @Get('todo/:id')
  async getTodo(@Param('id') id: string): Promise<{ data: TodoReadModel; message: string }> {
    return {
      data: { id: '1', title: 'Buy groceries', description: 'Buy groceries for the week', completed: false },
      message: 'Todo fetched successfully'
    }
  }

  @SwaggerDocumentation(
    {
      rawSchema: arraySchema(TodoReadModel),
      statusCode: HttpStatus.OK,
      success: true,
      description: 'Create a new branch conversation'
    },
    ApiExtraModels(TodoReadModel)
  )
  @Get('todos')
  async getTodos(): Promise<{ data: TodoReadModel[]; message: string }> {
    return {
      data: [{ id: '1', title: 'Buy groceries', description: 'Buy groceries for the week', completed: false }],
      message: 'Todo fetched successfully'
    }
  }
}
