export function getApiErrorMessage(error, fallback = 'Something went wrong.') {
    const detail = error?.response?.data?.detail;

    if (!detail) {
        return fallback;
    }

    if (typeof detail === 'string') {
        return detail;
    }

    if (Array.isArray(detail)) {
        const messages = detail
            .map((item) => {
                if (typeof item === 'string') {
                    return item;
                }
                if (item?.msg) {
                    return item.msg;
                }
                return null;
            })
            .filter(Boolean);

        return messages.length > 0 ? messages.join(' ') : fallback;
    }

    if (typeof detail === 'object' && detail.msg) {
        return detail.msg;
    }

    return fallback;
}
