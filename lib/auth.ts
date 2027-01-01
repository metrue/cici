import { getServerSession } from "next-auth/next"
import { NextAuthOptions } from "next-auth"
import GithubProvider from "next-auth/providers/github"
import { Session } from "next-auth"
import { isAuthorizedToWrite } from "./runtime/authz"

declare module "next-auth" {
  interface Session {
    accessToken?: string
    expires: string
  }
}

export async function getSession(): Promise<Session | null> {
  const session = await getServerSession(authOptions) as Session | null
  if (!session) {
    console.log('No session found')
    return null
  }
  if (!session.accessToken) {
    console.log('Session found, but no access token')
  } else {
    console.log('Session found with access token')
  }
  return session
}

export const authOptions: NextAuthOptions = {
  providers: [
    GithubProvider({
      clientId: process.env.GITHUB_ID!,
      clientSecret: process.env.GITHUB_SECRET!,
      authorization: {
        params: {
          scope: 'public_repo'
        }
      }
    }),
  ],
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account && account.access_token) {
        token.accessToken = account.access_token
      }
      // GitHub OAuth puts the login (username) on the `profile` object, not
      // on `account`. Capture it here so `session.user.username` is reliable
      // for owner-check logic. Falls back to whatever was on `account`
      // for compatibility with the previous behavior.
      const profileLogin =
        profile && typeof profile === 'object' && 'login' in profile
          ? (profile as { login?: string }).login
          : undefined
      const accountUsername =
        account && typeof account === 'object' && 'username' in account
          ? (account as { username?: string }).username
          : undefined
      if (profileLogin || accountUsername) {
        token.username = profileLogin ?? accountUsername
      }
      return token
    },
    async session({ session, token }) {
      session.accessToken = token.accessToken as string
      if (session.user) {
        session.user.username = token.username as string
      }
      session.canEdit = await isAuthorizedToWrite(session)
      return session
    }
  },
  secret: process.env.NEXTAUTH_SECRET,
  debug: process.env.NODE_ENV === 'development',
}