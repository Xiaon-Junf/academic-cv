---
# Leave the homepage title empty to use the site title
title: ''
summary: 'Jun-Feng Xie — computer vision researcher working on robust visual perception in challenging environments.'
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
        text: Explore my research
        url: /projects/
        icon: hero/arrow-right
      headings:
        about: ''
        education: ''
        interests: ''
    design:
      background:
        gradient_mesh:
          enable: true

      name:
        size: md

      avatar:
        size: medium
        shape: circle
  # - block: markdown
  #   content:
  #     title: 'Research trajectory'
  #     subtitle: ''
  #     text: |-
  #       My work follows one question: how can visual systems remain useful when the environment breaks the assumptions of standard computer vision?

  #       I began with underwater stereo calibration and 3D reconstruction, then extended that foundation into fish pose perception, dataset construction, and behavior-oriented sensing in real aquatic environments. In parallel, I studied domain generalization for crowd counting through feature decoupling and frequency-task alignment.

  #       The projects below are the core of my research path: one connected underwater perception project and two complementary studies of robust visual representation learning.
  #   design:
  #     columns: '1'
  - block: collection
    id: research
    content:
      title: Featured research
      text: Three project pages covering the research experiences I want to develop further in graduate study.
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
  # - block: markdown
  #   content:
  #     title: 'Research direction'
  #     text: |-
  #       I am interested in computer vision, 3D perception, machine learning, and embodied intelligence - especially where data collection, physical constraints, and distribution shift matter as much as the model architecture.
  #   design:
  #     columns: '1'

---
