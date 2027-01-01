/** POST a query to the site's own GraphQL endpoint from the browser; throws on a GraphQL or HTTP error. */
export async function graphql(query: string, variables: Record<string, unknown>) {
  const response = await fetch('/api/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  })

  const result = await response.json()
  if (result.errors) {
    throw new Error(result.errors[0].message)
  }
  if (!response.ok) {
    throw new Error(`GraphQL request failed: ${response.status}`)
  }
  return result.data
}
