"use client";

import * as React from "react";

/** True inside a `ShellBar`. In a file of its own, so that a part that only wants to know where it stands does not bring
 *  the whole shell with it. */
export const InShellBar = React.createContext(false);
