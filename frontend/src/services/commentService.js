import api from '../api/api';

export async function getComments() {
    const response = await api.get('/comments/');
    return response.data;
}

export async function getCommentsByBugId(bugId) {
    const comments = await getComments();
    return comments.filter((comment) => comment.bug_id === Number(bugId));
}

export async function createComment(commentData) {
    const response = await api.post('/comments/', commentData);
    return response.data;
}
