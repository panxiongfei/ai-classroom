import { useEffect, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

export default function DocViewer({ src }: { src: string }) {
  const [content, setContent] = useState<string>('加载中...')

  useEffect(() => {
    fetch(src)
      .then((res) => res.text())
      .then(setContent)
      .catch((e) => setContent(`加载失败：${e}`))
  }, [src])

  return (
    <article style={{ lineHeight: 1.6 }}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          img: ({ node, ...props }) => (
            <img 
              {...props} 
              style={{ maxWidth: '100%', height: 'auto', borderRadius: '8px' }}
              src={props.src?.replace('../public/', '/')}
            />
          ),
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          a: ({ node, ...props }) => (
            <a 
              {...props} 
              style={{ color: '#4CAF50', textDecoration: 'none' }}
              target="_blank" 
              rel="noopener noreferrer" 
            />
          )
        }}
      >
        {content}
      </ReactMarkdown>
    </article>
  )
}
