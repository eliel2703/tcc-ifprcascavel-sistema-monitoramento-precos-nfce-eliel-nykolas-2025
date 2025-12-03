# GenTracker

Aplicativo mobile para gerenciamento de compras através da leitura de notas fiscais eletrônicas.

## Sobre

Trabalho de Conclusão de Curso desenvolvido por Nykolas Kauan e Eliel Rocha. O aplicativo permite escanear QR Codes de notas fiscais eletrônicas, armazenar histórico de compras e criar listas de compras compartilháveis.

## Funcionalidades

- Leitura de QR Code de notas fiscais eletrônicas
- Armazenamento de histórico de compras
- Criação e gerenciamento de listas de compras
- Compartilhamento de listas entre usuários
- Análise de gastos e estatísticas
- Categorização automática de produtos com algoritmo de matching otimizado

## Tecnologias

- React Native com Expo
- TypeScript
- Firebase Authentication
- Firebase Firestore
- Expo Router para navegação
- AsyncStorage para cache local

## Estrutura do Projeto

```
GenTracker/
├── app/                    # Telas (Expo Router)
├── components/             # Componentes reutilizáveis
├── services/               # Lógica de negócio e integração
├── context/                # Gerenciamento de estado (Auth, Theme)
├── utils/                  # Funções utilitárias
├── config/                 # Configurações Firebase
├── types/                  # Tipos TypeScript
├── hooks/                  # Hooks customizados
└── assets/                 # Imagens e fontes
```

## Como Funciona

### Fluxo de Escaneamento

1. Usuário escaneia QR Code da nota fiscal
2. URL da SEFAZ é extraída e enviada para API de scraping
3. Dados retornam estruturados (produtos, preços, loja)
4. Produtos são categorizados automaticamente
5. Informações são salvas no Firestore
6. Histórico e estatísticas são atualizados

### Categorização de Produtos

O sistema utiliza um algoritmo de keyword matching com índice invertido, permitindo categorização ~100x mais rápida que métodos tradicionais. Os produtos são comparados com uma base de 1000+ produtos predefinidos.

## Configuração para Desenvolvimento

Este repositório é disponibilizado apenas para fins acadêmicos e de estudo. Para executar localmente:

### Pré-requisitos

- Node.js 18+
- Conta no Firebase
- Chaves de API próprias

### Instalação

```bash
git clone https://github.com/NykolasK/GenTracker.git
cd GenTracker
npm install
```

### Configuração

1. Crie um projeto no Firebase Console
2. Ative Authentication (Email/Password)
3. Ative Firestore Database
4. Configure as regras de segurança do Firestore
5. Copie `.env.example` para `.env`
6. Preencha com suas credenciais do Firebase
7. Configure sua própria API de scraping de NFC-e

Exemplo do `.env`:

```env
EXPO_PUBLIC_FIREBASE_API_KEY=sua-api-key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=seu-projeto.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=seu-projeto-id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=seu-projeto.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
EXPO_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abc123
EXPO_PUBLIC_API_BASE_URL=https://sua-api.com
```
### Executar

```bash
npm i
npm start
```

Pressione `a` para Android.

## Observações Importantes

- Este repositório não inclui credenciais de API ou Firebase
- A API de scraping de NFC-e não está incluída e deve ser implementada separadamente
- O projeto requer configuração completa do Firebase para funcionar

## Autores

- Nykolas Kauan da Silva de Freitas
- Eliel Rodrigo Cordeiro da Rocha

Trabalho de Conclusão de Curso - 2025

## Licença

Copyright (c) 2025 Eliel Rodrigo Cordeiro da Rocha e Nykolas Kauan da Silva de Freitas

All Rights Reserved.

Este código é disponibilizado apenas para visualização e fins educacionais. Nenhuma permissão é concedida para uso, cópia, modificação, distribuição ou execução do software sem autorização explícita por escrito dos autores.
