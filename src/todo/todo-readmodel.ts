import { ApiProperty } from '@nestjs/swagger'

export class TodoReadModel {
  @ApiProperty({ example: '123' })
  id: string

  @ApiProperty({ example: 'Buy groceries' })
  title: string

  @ApiProperty({ example: 'Buy groceries for the week' })
  description: string

  @ApiProperty({ example: true })
  completed: boolean
}

export class TodoAdminReadModel {
  @ApiProperty({ example: '123' })
  id: string

  @ApiProperty({ example: 'Buy groceries' })
  title: string

  @ApiProperty({ example: 'Buy groceries for the week' })
  description: string

  @ApiProperty({ example: true })
  completed: boolean
  @ApiProperty({ example: new Date() })
  deletedAt: Date

  @ApiProperty({ example: new Date() })
  createdAt: Date

  @ApiProperty({ example: new Date() })
  updatedAt: Date
}
