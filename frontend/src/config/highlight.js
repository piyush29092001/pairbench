import hljs from 'highlight.js/lib/core'
import javascript from 'highlight.js/lib/languages/javascript'
import typescript from 'highlight.js/lib/languages/typescript'
import json from 'highlight.js/lib/languages/json'
import xml from 'highlight.js/lib/languages/xml'
import css from 'highlight.js/lib/languages/css'
import markdown from 'highlight.js/lib/languages/markdown'
import bash from 'highlight.js/lib/languages/bash'
import python from 'highlight.js/lib/languages/python'

hljs.registerLanguage('javascript', javascript)
hljs.registerLanguage('typescript', typescript)
hljs.registerLanguage('json', json)
hljs.registerLanguage('xml', xml)
hljs.registerLanguage('css', css)
hljs.registerLanguage('markdown', markdown)
hljs.registerLanguage('bash', bash)
hljs.registerLanguage('python', python)

const byExt = {
    js: 'javascript', mjs: 'javascript', cjs: 'javascript', jsx: 'javascript',
    ts: 'typescript', tsx: 'typescript', json: 'json', html: 'xml', xml: 'xml', svg: 'xml',
    css: 'css', md: 'markdown', sh: 'bash', py: 'python',
}

export const languageFor = (fileName = '') => byExt[ fileName.split('.').pop()?.toLowerCase() ] || null

export const highlight = (code, fileName) => {
    const lang = languageFor(fileName)
    if (!lang) return escapeHtml(code)
    try {
        return hljs.highlight(code, { language: lang, ignoreIllegals: true }).value
    } catch {
        return escapeHtml(code)
    }
}

export const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export default hljs
