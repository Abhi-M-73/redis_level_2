import redis from "../config/redis.js";

const rateLimiter = async (req, res, next) => {
    try {
        const { ip } = req;
        const key = `rate-limit:${ip}`

        const request = await redis.incr(key);
        if (request === 1) {
            await redis.expire(key, 60);
        }

        if (request > 5) {
            return res.status(403).json({
                message: "To many requests.",
                success: false
            });
        }

        next()
    } catch (error) {
        return res.status(403).json({
            message: "Error in rate limiter",
            success: false,
            error
        });
    }
}

export default rateLimiter;