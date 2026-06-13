# N8N Workflow Generator

## Overview

N8N Workflow Generator is a Generative AI-powered platform that converts natural language instructions into executable n8n workflows.

The system enables users to describe an automation in plain English and automatically generates the corresponding n8n workflow JSON, visual workflow graph, and exportable workflow file.

Example:

**User Prompt**

> Every day read Gmail messages, summarize them using Gemini, save the summary to Google Sheets, and send a Telegram notification.

**Generated Output**

* Trigger Node
* Gmail Node
* Gemini LLM Node
* Google Sheets Node
* Telegram Node
* Valid n8n workflow JSON

---

# Problem Statement

Building automation workflows in n8n requires users to:

* Understand available nodes
* Configure integrations manually
* Create workflow connections
* Handle workflow logic and branching
* Learn n8n workflow structure

This creates a significant learning curve for beginners and non-technical users.

Our goal is to bridge this gap using Large Language Models and workflow synthesis.

---

# Key Features

## Natural Language Workflow Generation

Users can describe workflows in plain English.

Example:

> When a new Typeform response arrives, save it to Airtable and notify Slack.

The system automatically generates:

* Workflow nodes
* Connections
* Parameters
* Exportable JSON

---

## Intelligent Integration Detection

The platform automatically identifies required services and integrations.

Examples:

* Gmail
* Google Sheets
* Airtable
* Slack
* Telegram
* OpenAI
* Gemini
* HTTP APIs
* Webhooks

Users can select preferred services before workflow generation.

---

## Interactive Workflow Canvas

Generated workflows are visualized using a drag-and-drop canvas.

Features:

* Node editing
* Connection editing
* Workflow visualization
* Real-time updates
* Manual workflow refinement

---

## Multi-Provider LLM Support

Supports:

* OpenAI
* Gemini
* Groq
* Ollama (local models)

Users can switch providers without changing workflow logic.

---

## n8n Export Support

Generated workflows can be:

* Downloaded as JSON
* Copied directly to clipboard
* Imported into n8n
* Deployed through n8n APIs

---

# System Architecture

```text
User Prompt
      ↓
Intent Understanding
      ↓
Integration Detection
      ↓
Integration Selection UI
      ↓
Prompt Refinement
      ↓
Fine-Tuned Qwen Model
      ↓
Workflow JSON Generation
      ↓
Workflow Validation
      ↓
Visual Canvas Rendering
      ↓
n8n Export
```

---

# Machine Learning Pipeline

## Dataset Collection

Collected workflows from public repositories:

* Zie619/n8n-workflows
* Danitilahun/n8n-workflow-templates

### Dataset Statistics

* 4,033 unique workflows
* 495 unique node types
* 32,264 prompt-workflow pairs

---

## Data Processing

### Workflow Cleaning

* Removed sticky notes
* Removed metadata noise
* Standardized workflow structure
* Filtered corrupted workflows

### Prompt Generation

Generated multiple prompt variations for every workflow to improve generalization.

Example:

Workflow A

Prompt 1:

> Create a Gmail to Slack automation.

Prompt 2:

> Notify Slack when a Gmail email arrives.

Prompt 3:

> Connect Gmail and Slack for email alerts.

---

## Dataset Splitting

Workflow-level splitting was performed to prevent data leakage.

Final dataset:

* Train: 11,770 samples
* Validation: 1,476 samples
* Test: 1,484 samples

---

# Model Training

## Base Model

Qwen2.5-Coder-7B-Instruct

---

## Fine-Tuning Method

QLoRA (Quantized Low-Rank Adaptation)

Benefits:

* Reduced memory usage
* Faster training
* Cost-efficient fine-tuning

---

## Training Framework

Unsloth

Advantages:

* Faster training
* Lower VRAM requirements
* Optimized LoRA fine-tuning

---

## Training Configuration

* Context Length: 6144
* LoRA Rank: 16
* LoRA Alpha: 16
* Learning Rate: 2e-4
* Epochs: 1
* Trainable Parameters: 40.3 Million

---

# Results

## Training Metrics

Final Validation Loss:

```text
0.3777
```

Final Training Loss:

```text
0.4699
```

---

## Evaluation

Model evaluated on unseen prompts.

### JSON Validity

```text
93.3%
(14 / 15 workflows generated valid JSON)
```

### Generalization

Successfully generated workflows involving:

* Gmail
* Slack
* Telegram
* Airtable
* Typeform
* Gemini
* OpenAI
* Webhooks
* HTTP APIs

without memorizing training prompts.

---

# Technology Stack

## Frontend

* React
* Vite
* SVG Workflow Canvas
* Lucide Icons

## Backend

* JavaScript
* Workflow Compiler
* Provider Abstraction Layer

## AI / ML

* Qwen2.5-Coder-7B
* Hugging Face Transformers
* Unsloth
* QLoRA

## Data Processing

* Python
* Pandas
* NumPy

---

# Future Improvements

* Multi-agent workflow planning
* Automatic credential mapping
* Workflow execution simulation
* Reinforcement learning from workflow feedback
* Multi-branch workflow optimization
* Automated workflow validation against n8n schemas

---

# Project Impact

The project demonstrates how Generative AI can transform workflow automation by enabling users to create complex automation systems using natural language instead of manual workflow construction.

# Demo: https://drive.google.com/file/d/1JpT9AgxeXRVDHDPdXxJRCGXQhGr0wwjo/view?usp=sharing

By combining large-scale workflow datasets, LLM fine-tuning, workflow synthesis, and visual editing, the platform reduces the barrier to building automation workflows while maintaining compatibility with the n8n ecosystem.
