const sendEmail = async (email) => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            if (!email) {
                return reject(new Error("Email is required"));
            }
            resolve(`Email sent to: ${email}`);
        }, 5000);
    });
}

export default sendEmail