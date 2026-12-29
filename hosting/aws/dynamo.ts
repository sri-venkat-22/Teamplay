import {
  ConditionalCheckFailedException,
  DeleteItemCommand,
  DynamoDBClient,
  GetItemCommand,
  PutItemCommand,
} from '@aws-sdk/client-dynamodb'
import { gzipSync, gunzipSync } from 'node:zlib'
import type { RoomStore } from '../rooms.ts'

async function commit(write: Promise<unknown>) {
  try {
    await write
    return true
  } catch (error) {
    if (error instanceof ConditionalCheckFailedException) return false
    throw error
  }
}

export function dynamoRooms(TableName: string, client = new DynamoDBClient({})): RoomStore {
  const key = (code: string) => ({ code: { S: code } })
  const match = (revision: number) => ({
    ConditionExpression: '#rev = :revision',
    ExpressionAttributeNames: { '#rev': 'revision' },
    ExpressionAttributeValues: { ':revision': { N: String(revision) } },
  })

  return {
    async read(code, now) {
      const { Item } = await client.send(
        new GetItemCommand({ TableName, Key: key(code), ConsistentRead: true }),
      )
      // DynamoDB removes expired items asynchronously. Enforce expiry at read time too.
      if (!Item || Number(Item.expires.N) * 1000 <= now) return null
      return { revision: Number(Item.revision.N), body: gunzipSync(Item.body.B!).toString() }
    },
    save(code, revision, body, expires) {
      const condition =
        revision === 0
          ? {
              ConditionExpression: 'attribute_not_exists(#code) OR #expires <= :now',
              ExpressionAttributeNames: { '#code': 'code', '#expires': 'expires' },
              ExpressionAttributeValues: { ':now': { N: String(Math.floor(Date.now() / 1000)) } },
            }
          : match(revision)
      return commit(
        client.send(
          new PutItemCommand({
            TableName,
            Item: {
              ...key(code),
              revision: { N: String(revision + 1) },
              expires: { N: String(Math.ceil(expires / 1000)) },
              // The players and tables in a tournament repeat many of the same fields.
              body: { B: gzipSync(body, { level: 1 }) },
            },
            ...condition,
          }),
        ),
      )
    },
    remove(code, revision) {
      return commit(
        client.send(new DeleteItemCommand({ TableName, Key: key(code), ...match(revision) })),
      )
    },
  }
}
