import { NextResponse } from "next/server";

/** Relative 303 redirect: correct behind the Netlify proxy and in local `netlify dev`. */
export const seeOther = (path: string) => new NextResponse(null, { status: 303, headers: { Location: path } });
