# Swagger Document Decorator

A NestJS experiment in **keeping API documentation in sync with code** — by generating Swagger examples from the same type an endpoint already returns.

## The problem

Hand-written Swagger examples rot. Every time an endpoint's return type changes, you have to hunt down and update its hardcoded examples by hand. In practice that doesn't happen: documentation drifts, then becomes outdated, and once it's outdated it usually _stays_ outdated — at which point it does more harm than good.

## The idea

Instead of describing each response twice (once as a return type, once as a Swagger example), describe it **once** and reuse it.

So for each domain concept we introduce a read model — here, `TodoReadModel` — annotated with Swagger's `@ApiProperty`:

```ts
// src/todo/todo-readmodel.ts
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
```

### Use it on an endpoint, todo.controller.ts

```ts
// src/todo/todo.controller.ts
import { Controller, Get, HttpStatus, Param } from '@nestjs/common'
import { SwaggerDocumentation } from '../swagger-util'
import { TodoReadModel } from './todo-readmodel'

  @SwaggerDocumentation(
    { model: TodoReadModel, statusCode: HttpStatus.OK, success: true, description: 'Create a new branch conversation' },
    ApiExtraModels(TodoReadModel)
  )
  @Get('todo/:id')
  async getTodo(): Promise<TodoReadModel> {
    return {
        id: '1',
        title: 'Buy groceries',
        description: 'Buy groceries for the week',
        completed: false
      }
  }
```

This single class is now used **both** as the return type in the controller **and** as the source of the Swagger example. There's only one place to edit.

## The result

We wrote a decorator — `SwaggerDocumentation` (in [`src/swagger-util.ts`](src/swagger-util.ts)) — that takes that annotated model and produces the full documented response, wrapped in our standard response envelope.

For `GET /todo/:id`, the model becomes the `data` of the example, and a `400` response (with field-level `formValidation`) is added automatically:

![Generated Swagger docs for GET /todo/:id — the data example is built from TodoReadModel](public/pic-of-tood-get.png)

The same model can describe a list response too. For `GET /todos`, `data` is an array of the **identical** model — the documented example matches exactly what the endpoint returns:

![GET /todos documents data as an array of the same TodoReadModel](public/pic-of-identical-doc.png)

The gap between "what the endpoint returns" and "what the docs claim it returns" is now (almost) gone.

## Try it yourself

```bash
docker compose up --build
```

Then open the Swagger UI, change `TodoReadModel` (add a field, remove one — anything), and reload the page.

Oops — the documentation updated itself too. 🎉

## Getting started

```bash
pnpm install
pnpm dev            # nest start --watch
```

- API: `http://localhost:3000`
- Swagger UI: `http://localhost:3000/api-docs`
- OpenAPI JSON: `http://localhost:3000/api-docs-json`

### With Docker (hot reload)

```bash
docker compose up --build
```

The source is bind-mounted into the container and `node_modules` is kept in a separate volume, so edits on the host trigger Nest's watch-recompile inside the container. See `docker-compose.yml`.

## API reference

When the response `data` isn't a single model, use these to build the inline schema:

- **`arraySchema(model)`** — an array of the model: `TodoReadModel[]`.
- **`paginatedSchema(model, index = 'contents')`** — a pagination wrapper: `{ [index]: model[], totalPages: number }`.

### `SwaggerFileAPI(fileName = 'file', model?)`

A separate decorator for documenting `multipart/form-data` file uploads. It sets an `@ApiBody` with a binary `file` field, optionally merged (`allOf`) with a model's fields, and registers the model with `ApiExtraModels`.
