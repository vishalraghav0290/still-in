import React from 'react'

// The dinner guests have illustrated portraits. New guests get initials.
const colors = ['#c5ddfa', '#ffc5c8', '#bce5d6', '#e4d7ff', '#ffe497']
const skin = ['#ffcf96', '#c77d50', '#ffdfb6', '#985437']
const shirts = ['#ffcf51', '#ff6244', '#4797cf', '#f5abcf']

export default function Avatar({ name, index, demo }) {
  const background = colors[index % colors.length]
  if (!demo || index > 3) {
    return <span aria-hidden="true" className="avatar" style={{ background }}>{name[0].toUpperCase()}</span>
  }
  return (
    <svg aria-hidden="true" className="avatar" viewBox="0 0 56 56" style={{ background }}
      stroke="#231f1a" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" fill="#231f1a">
      {index === 1 && <path d="M7 45c7-9 3-18 6-26 6-16 27-16 31 2 2 9-1 17 6 24-7 9-35 9-43 0Z" />}
      <path fill={shirts[index]} d="M7 59q2-15 21-15t21 15Z" />
      <g fill={skin[index]}>
        <path d="M23 38v7q4 7 10 0v-7" />
        <path d="M15 25Q14 9 28 10t13 15c7-1 6 9 0 9q-3 9-13 9t-13-9c-6 0-7-10 0-9Z" />
      </g>
      {index === 0 && <path d="M15 28q-10-13 1-15 0-8 10-5 8-6 12 2 12 2 3 16l-3-8q-6 5-11 1-6 5-10 2Z" />}
      {index === 1 && <path d="M14 29q-3-18 13-19t15 18Q32 23 30 16q-6 9-16 13Z" />}
      {index === 2 && <path fill="#e78339" d="M15 29Q6 18 16 13q2-8 9-4 7-7 11 1 12 0 5 17l-3-8q-7 5-13 1l-7 2Z" />}
      {index === 3 && <path d="M15 27q-10-3-4-10-3-7 5-8 2-7 9-3 5-6 10 0 9-2 9 7 8 4-2 14l-3-6q-6 1-8-3-8 5-12 2Z" />}
      <path d="M22 28v1.4M34 28v1.4" strokeWidth="2.8" />
      {index === 2 && (
        <g fill="none"><circle cx="21" cy="28" r="5.6" /><circle cx="35" cy="28" r="5.6" /><path d="M27 28h2" /></g>
      )}
      <path d="M24 35q4 4 8 0" fill="none" />
    </svg>
  )
}
