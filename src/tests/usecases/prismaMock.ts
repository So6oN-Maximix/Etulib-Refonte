import { vi } from "vitest";

/**
 * Faux client Prisma : chaque `prisma.<modèle>.<méthode>` est un vi.fn() créé à la demande.
 * Les tests programment les réponses (mockResolvedValue) et vérifient les appels.
 */
type Fn = ReturnType<typeof vi.fn>;

const fns = new Map<string, Fn>();
function getFn(key: string): Fn {
    let fn = fns.get(key);
    if (!fn) {
        fn = vi.fn();
        fns.set(key, fn);
    }
    return fn;
}

function model(name: string) {
    return new Proxy({}, {
        get: (_target, method) => (typeof method === "symbol" || method === "then" ? undefined : getFn(`${name}.${method}`))
    });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const prismaMock: any = new Proxy({}, {
    get: (_target, prop) => {
        if (typeof prop === "symbol" || prop === "then") return undefined;
        if (prop === "$transaction") return getFn("$transaction");
        return model(prop);
    }
});

export function resetPrismaMock() {
    fns.forEach((fn) => fn.mockReset());
    getFn("$transaction").mockImplementation(async (operations: unknown[]) => Promise.all(operations));
}