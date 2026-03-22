import { SessionUtils } from "../auth/utils/session.utils";
import { UserDto } from "../user/user.interface";

export async function getAuthUser(sessionToken: string): Promise<UserDto> {
    if (!sessionToken)
        throw new Error ("No authentification token provided");

    const cleanToken = sessionToken.startsWith("Bearer ") ? sessionToken.substring(7) : sessionToken;
    if (!cleanToken)
        throw new Error ("Invalid authentification token format");

    const session = await SessionUtils.validate(cleanToken);
    if (!session || !session.user) {
        throw new Error("Invalid or expired session");
    }

    return {
        id: session.user.id,
        firstName: session.user.firstName,
        lastName: session.user.lastName,
        email: session.user.email
    };
}