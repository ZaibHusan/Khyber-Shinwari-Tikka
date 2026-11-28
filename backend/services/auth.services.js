

export const isLogin = async (Body) => {
    const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD
    const ADMIN_EMAIL = process.env.ADMIN_EMAIL

    if (Body.email === ADMIN_EMAIL && Body.password === ADMIN_PASSWORD) {
        return true
    }
    return false
}