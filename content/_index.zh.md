---
# Leave the homepage title empty to use the site title
title: ''
summary: '谢峻锋 — 聚焦复杂环境下鲁棒视觉感知的计算机视觉研究者。'
date: 2022-10-24
type: landing

sections:
  - block: resume-biography-3
    content:
      # Choose a user profile to display (a folder name within `content/authors/`)
      username: me
      text: ''
      # Show a call-to-action button under your biography? (optional)
      button:
        text: 探索我的研究
        url: /projects/
        icon: hero/arrow-right
      headings:
        about: '个人简介'
        education: '教育背景'
        interests: '研究兴趣'
    design:
      background:
        gradient_mesh:
          enable: true

      name:
        size: md

      avatar:
        size: medium
        shape: circle
  - block: collection
    id: research
    content:
      title: 精选研究
      text: 以下三个项目页面介绍了我希望在研究生阶段继续深入探索的核心研究经历。
      filters:
        folders:
          - projects
        featured_only: true
    design:
      view: article-grid
      columns: 3
      fill_image: false
      show_date: false
      show_read_time: false
      show_read_more: true
---
