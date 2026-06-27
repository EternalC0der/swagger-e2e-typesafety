import { applyDecorators, HttpStatus, Type } from '@nestjs/common'
import { ApiBody, ApiExtraModels, ApiResponse, getSchemaPath } from '@nestjs/swagger'

type SchemaObject = Record<string, any>

interface DocBase {
  statusCode?: HttpStatus
  message?: string
  success?: boolean
  description?: string
}

interface DocWithModel<T> extends DocBase {
  model: Type<T>
  rawSchema?: never
}

interface DocWithoutModel extends DocBase {
  model?: never
  rawSchema?: SchemaObject
}

type ResponseDoc<T> = DocWithModel<T> | DocWithoutModel

type SwaggerDocInput<T> = ResponseDoc<T> | MethodDecorator

const DEFAULT_BAD_REQUEST: DocWithoutModel = {
  statusCode: HttpStatus.BAD_REQUEST,
  success: false,
  message: 'INVALID_INPUTS'
}

const formValidationErrorSchema: SchemaObject = {
  type: 'array',
  items: {
    type: 'object',
    required: ['property', 'message'],
    properties: {
      property: { type: 'string' },
      message: { type: 'string' }
    }
  }
}

export function SwaggerDocumentation<T>(...docs: Array<SwaggerDocInput<T>>): MethodDecorator {
  const responseDocs = docs.filter(isResponseDoc)
  const extraDecorators = docs.filter(isMethodDecorator)

  const groupedByStatus = groupByStatus([...responseDocs, DEFAULT_BAD_REQUEST])
  const apiResponses = Object.entries(groupedByStatus).map(([status, group]) => buildApiResponse(Number(status), group))

  return applyDecorators(ApiExtraModels(...collectModels(responseDocs)), ...extraDecorators, ...apiResponses)
}

function buildApiResponse<T>(status: number, docs: ResponseDoc<T>[]): MethodDecorator {
  const success = isSuccessStatus(status) && docs.every(doc => doc.success !== false)
  const oneOf = docs.map(doc => buildEnvelopeSchema(doc, status, success))
  const description = joinDescriptions(docs)

  return ApiResponse({
    status,
    ...(description && { description }),
    ...(oneOf.length > 0 && { schema: { oneOf } })
  })
}

function buildEnvelopeSchema<T>(doc: ResponseDoc<T>, status: number, success: boolean): SchemaObject {
  const properties: SchemaObject = {
    success: { enum: [success], example: success },
    statusCode: { enum: [status], example: status },
    message: { type: 'string', example: doc.message ?? null }
  }
  const required = ['success', 'statusCode']

  if (success) {
    const dataSchema = doc.model ? { $ref: getSchemaPath(doc.model) } : doc.rawSchema
    if (dataSchema) {
      properties.data = dataSchema
      required.push('data')
    }
  } else {
    required.push('message')
    if (status === HttpStatus.BAD_REQUEST) {
      properties.formValidation = formValidationErrorSchema
      required.push('formValidation')
    }
  }

  return { type: 'object', properties, required }
}

function groupByStatus<T>(docs: ResponseDoc<T>[]): Record<number, ResponseDoc<T>[]> {
  return docs.reduce<Record<number, ResponseDoc<T>[]>>((groups, doc) => {
    const status = doc.statusCode ?? HttpStatus.OK
    ;(groups[status] ??= []).push(doc)
    return groups
  }, {})
}

function collectModels<T>(docs: ResponseDoc<T>[]): Type<T>[] {
  const models = docs.filter((doc): doc is DocWithModel<T> => !!doc.model).map(doc => doc.model)
  return Array.from(new Set(models))
}

function joinDescriptions<T>(docs: ResponseDoc<T>[]): string | undefined {
  const text = docs
    .map(doc => doc.description)
    .filter(Boolean)
    .join('\n')
  return text || undefined
}

function isSuccessStatus(status: number): boolean {
  return status >= 200 && status < 300
}

function isMethodDecorator<T>(doc: SwaggerDocInput<T>): doc is MethodDecorator {
  return typeof doc === 'function'
}

function isResponseDoc<T>(doc: SwaggerDocInput<T>): doc is ResponseDoc<T> {
  return typeof doc === 'object'
}

export function paginatedSchema<T>(model: Type<T>, index = 'contents'): SchemaObject {
  return {
    type: 'object',
    required: [index, 'totalPages'],
    properties: {
      [index]: { type: 'array', items: { $ref: getSchemaPath(model) } },
      totalPages: { type: 'number', example: 1 }
    }
  }
}

export function arraySchema<T>(model: Type<T>): SchemaObject {
  return {
    type: 'array',
    items: { $ref: getSchemaPath(model) }
  }
}

export function SwaggerFileAPI<T>(fileName = 'file', model?: Type<T>) {
  return (target: object, propertyKey: string | symbol, descriptor: PropertyDescriptor) => {
    const fileSchema: SchemaObject = {
      type: 'object',
      properties: {
        [fileName]: { type: 'string', format: 'binary' }
      }
    }

    const schema: SchemaObject = model ? { allOf: [{ $ref: getSchemaPath(model) }, fileSchema] } : fileSchema

    if (model) {
      ApiExtraModels(model)(target, propertyKey, descriptor)
    }

    ApiBody({ schema })(target, propertyKey, descriptor)
  }
}
