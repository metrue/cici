import "next-auth";

declare module "next-auth" {
  interface Session {
    accessToken?: string;
    /** Whether to show the owner's controls. The server checks every write itself. */
    canEdit?: boolean;
    expires: string;
    user?: {
      name?: string | null;
      email?: string | null;
      image?: string | null;
      repoUrl?: string;
      username?: string; // Add this line
    };
  }
}