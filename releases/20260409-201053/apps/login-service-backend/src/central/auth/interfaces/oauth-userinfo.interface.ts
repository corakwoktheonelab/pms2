//oauth-userInfo.interface.ts
/*  
 * oauth-userfo.interface.ts
 * - Defines the structure of the user information returned by OAuth providers. 
 * - This interface is used to type the data received from providers like Google, Facebook, etc., ensuring consistent handling of user info across the authentication flow.
*/
export interface OAuthUserInfo {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  preferred_username?: string;
}