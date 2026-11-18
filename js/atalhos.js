document.addEventListener('DOMContentLoaded', () => {
    
    // ==========================================
    // 1. VERIFICAÇÃO DE AUTENTICAÇÃO
    // ==========================================
    const userId = localStorage.getItem('user_id');
    if (!userId) {
        window.location.href = 'login.html';
        return;
    }

    const BASE_URL = 'http://localhost/arquivos_wordpress/wp-json/api';

    // ==========================================
    // 2. CAPTURA DE ELEMENTOS DO DOM
    // ==========================================
    
    // Listas na tela principal
    const listaIp = document.getElementById('lista-atalhos-ip');
    const listaServico = document.getElementById('lista-atalhos-servico');

    // Elementos do Modal de IP
    const modalIp = document.getElementById('modal-ip');
    const tituloModalIp = document.getElementById('titulo-modal-ip');
    const formIp = document.getElementById('form-ip');
    const inputIdIp = document.getElementById('id_ip');
    const inputNomeIp = document.getElementById('nome_ip');
    const inputEnderecoIp = document.getElementById('endereco_ip');

    // Elementos do Modal de Serviço
    const modalServico = document.getElementById('modal-servico');
    const tituloModalServico = document.getElementById('titulo-modal-servico');
    const formServico = document.getElementById('form-servico');
    const inputIdServico = document.getElementById('id_servico');
    const inputNomeServico = document.getElementById('nome_servico');
    const inputIpServico = document.getElementById('ip_servico') || document.getElementById('ip_serviço'); // Fallback caso ainda tenha o 'ç' no HTML
    const inputPortaServico = document.getElementById('porta_servico');
    const selectProtocoloServico = document.getElementById('protocolo_servico');
    const selectChainServico = document.getElementById('chain_servico');
    const divCampoIpInterno = document.getElementById('campo-ip-interno-modal');
    const inputIpInternoServico = document.getElementById('ip_interno_servico');

    // ==========================================
    // 3. CONTROLE DE ABERTURA E FECHAMENTO DOS MODAIS
    // ==========================================

    // Abrir Modal IP (Modo Criação)
    document.getElementById('btn-abrir-modal-ip').addEventListener('click', () => {
        formIp.reset();
        inputIdIp.value = '';
        tituloModalIp.textContent = 'Cadastrar Atalho de IP';
        modalIp.classList.remove('hidden');
        inputNomeIp.focus();
    });

    // Fechar Modal IP
    document.getElementById('btn-fechar-modal-ip').addEventListener('click', () => {
        modalIp.classList.add('hidden');
    });

    // Abrir Modal Serviço (Modo Criação)
    document.getElementById('btn-abrir-modal-servico').addEventListener('click', () => {
        formServico.reset();
        inputIdServico.value = '';
        tituloModalServico.textContent = 'Cadastrar Atalho de Serviço';
        divCampoIpInterno.classList.add('hidden'); // Garante que comece escondido (padrão INPUT)
        inputIpInternoServico.required = false;
        modalServico.classList.remove('hidden');
        inputNomeServico.focus();
    });

    // Fechar Modal Serviço
    document.getElementById('btn-fechar-modal-servico').addEventListener('click', () => {
        modalServico.classList.add('hidden');
    });

    // Dinâmica da Chain (INPUT vs FORWARD) dentro do Modal de Serviço
    selectChainServico.addEventListener('change', (e) => {
        if (e.target.value === 'FORWARD') {
            divCampoIpInterno.classList.remove('hidden');
            inputIpInternoServico.required = true;
        } else {
            divCampoIpInterno.classList.add('hidden');
            inputIpInternoServico.required = false;
            inputIpInternoServico.value = '';
        }
    });

    // ==========================================
    // 4. LISTAGEM DE ATALHOS (GET)
    // ==========================================

    async function carregarAtalhosIP() {
        try {
            listaIp.innerHTML = '<p class="text-gray-500 italic text-sm">Carregando atalhos de IP...</p>';
            const response = await fetch(`${BASE_URL}/atalho_ip/usuario/${userId}`);
            if (!response.ok) throw new Error('Erro ao buscar IPs');

            const dados = await response.json();
            listaIp.innerHTML = '';

            if (!Array.isArray(dados) || dados.length === 0) {
                listaIp.innerHTML = '<p class="text-gray-500 italic text-sm">Nenhum atalho de IP cadastrado.</p>';
                return;
            }

            dados.forEach(item => {
                if (!item.meta || !item.meta.nome_atalho_ip) return;

                const card = document.createElement('div');
                card.className = 'flex justify-between items-center p-3 border border-gray-200 rounded-lg hover:bg-blue-50/40 transition-colors';
                
                card.innerHTML = `
                    <div>
                        <div class="font-bold text-blue-700">${item.meta.nome_atalho_ip}</div>
                        <div class="text-sm text-gray-600 font-mono">${item.meta.ip_atalho_ip}</div>
                    </div>
                    <div class="flex items-center gap-2">
                        <button class="btn-editar text-blue-600 hover:bg-blue-100 p-2 rounded-full transition-colors" title="Editar IP">
                            ✏️
                        </button>
                        <button class="btn-deletar text-red-600 hover:bg-red-100 p-2 rounded-full transition-colors" title="Excluir IP">
                            🗑️
                        </button>
                    </div>
                `;

                // Evento Editar IP
                card.querySelector('.btn-editar').addEventListener('click', () => {
                    inputIdIp.value = item.id;
                    inputNomeIp.value = item.meta.nome_atalho_ip;
                    inputEnderecoIp.value = item.meta.ip_atalho_ip;
                    tituloModalIp.textContent = 'Editar Atalho de IP';
                    modalIp.classList.remove('hidden');
                });

                // Evento Deletar IP
                card.querySelector('.btn-deletar').addEventListener('click', () => {
                    deletarRegistro('atalho_ip', item.id, card, listaIp, 'IP');
                });

                listaIp.appendChild(card);
            });
        } catch (error) {
            console.error(error);
            listaIp.innerHTML = '<p class="text-red-500 text-sm">Erro ao carregar atalhos de IP.</p>';
        }
    }

    async function carregarAtalhosServico() {
        try {
            listaServico.innerHTML = '<p class="text-gray-500 italic text-sm">Carregando atalhos de Serviços...</p>';
            const response = await fetch(`${BASE_URL}/atalho_servico/usuario/${userId}`);
            if (!response.ok) throw new Error('Erro ao buscar Serviços');

            const dados = await response.json();
            listaServico.innerHTML = '';

            if (!Array.isArray(dados) || dados.length === 0) {
                listaServico.innerHTML = '<p class="text-gray-500 italic text-sm">Nenhum atalho de serviço cadastrado.</p>';
                return;
            }

            dados.forEach(item => {
                if (!item.meta || !item.meta.nome_atalho_servico) return;

                const m = item.meta;
                const detalheChain = m.chain_atalho_servico === 'FORWARD' 
                    ? `FORWARD &rarr; ${m.ip_interno_atalho_servico || m.ip_atalho_servico}` 
                    : `INPUT (${m.ip_atalho_servico || 'Firewall'})`;

                const card = document.createElement('div');
                card.className = 'flex justify-between items-center p-3 border border-gray-200 rounded-lg hover:bg-purple-50/40 transition-colors';
                
                card.innerHTML = `
                    <div>
                        <div class="font-bold text-purple-700">${m.nome_atalho_servico}</div>
                        <div class="text-xs text-gray-600 font-mono mt-0.5">
                            Porta <span class="font-semibold">${m.porta_atalho_servico}/${m.protocolo_atalho_servico.toUpperCase()}</span> | ${detalheChain}
                        </div>
                    </div>
                    <div class="flex items-center gap-2">
                        <button class="btn-editar text-purple-600 hover:bg-purple-100 p-2 rounded-full transition-colors" title="Editar Serviço">
                            ✏️
                        </button>
                        <button class="btn-deletar text-red-600 hover:bg-red-100 p-2 rounded-full transition-colors" title="Excluir Serviço">
                            🗑️
                        </button>
                    </div>
                `;

                // Evento Editar Serviço
                card.querySelector('.btn-editar').addEventListener('click', () => {
                    inputIdServico.value = item.id;
                    inputNomeServico.value = m.nome_atalho_servico;
                    if (inputIpServico) inputIpServico.value = m.ip_atalho_servico || '';
                    inputPortaServico.value = m.porta_atalho_servico;
                    selectProtocoloServico.value = m.protocolo_atalho_servico;
                    selectChainServico.value = m.chain_atalho_servico;

                    // Ajusta visibilidade do IP Interno conforme a Chain salva
                    if (m.chain_atalho_servico === 'FORWARD') {
                        divCampoIpInterno.classList.remove('hidden');
                        inputIpInternoServico.required = true;
                        inputIpInternoServico.value = m.ip_interno_atalho_servico || '';
                    } else {
                        divCampoIpInterno.classList.add('hidden');
                        inputIpInternoServico.required = false;
                        inputIpInternoServico.value = '';
                    }

                    tituloModalServico.textContent = 'Editar Atalho de Serviço';
                    modalServico.classList.remove('hidden');
                });

                // Evento Deletar Serviço
                card.querySelector('.btn-deletar').addEventListener('click', () => {
                    deletarRegistro('atalho_servico', item.id, card, listaServico, 'serviço');
                });

                listaServico.appendChild(card);
            });
        } catch (error) {
            console.error(error);
            listaServico.innerHTML = '<p class="text-red-500 text-sm">Erro ao carregar atalhos de serviços.</p>';
        }
    }

    // ==========================================
    // 5. SALVAR / ATUALIZAR (POST & PUT)
    // ==========================================

    // Submit do Formulário de IP
    formIp.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const id = inputIdIp.value;
        const nomeLimpo = inputNomeIp.value.trim().replace(/\s+/g, '_'); // Garante que não tenha espaços
        
        const payload = {
            user_id: userId,
            titulo: nomeLimpo,
            conteudo: 'Atalho pessoal de endereço IP',
            nome_atalho_ip: nomeLimpo,
            ip_atalho_ip: inputEnderecoIp.value.trim(),
            escopo_atalho_ip: 0 // Fixo como Pessoal (0)
        };

        const url = id ? `${BASE_URL}/atalho_ip/${id}` : `${BASE_URL}/atalho_ip`;
        const method = id ? 'PUT' : 'POST';

        try {
            const response = await fetch(url, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!response.ok) throw new Error('Erro ao salvar IP');

            modalIp.classList.add('hidden');
            carregarAtalhosIP();
        } catch (error) {
            console.error(error);
            alert('Falha ao salvar o atalho de IP.');
        }
    });

    // Submit do Formulário de Serviço
    formServico.addEventListener('submit', async (e) => {
        e.preventDefault();

        const id = inputIdServico.value;
        const nomeLimpo = inputNomeServico.value.trim().replace(/\s+/g, '_');
        const chain = selectChainServico.value;

        const payload = {
            user_id: userId,
            titulo: nomeLimpo,
            conteudo: 'Atalho pessoal de serviço de rede',
            nome_atalho_servico: nomeLimpo,
            ip_atalho_servico: inputIpServico ? inputIpServico.value.trim() : '',
            porta_atalho_servico: parseInt(inputPortaServico.value, 10),
            protocolo_atalho_servico: selectProtocoloServico.value,
            chain_atalho_servico: chain,
            ip_interno_atalho_servico: chain === 'FORWARD' ? inputIpInternoServico.value.trim() : null,
            escopo_atalho_servico: 0 // Fixo como Pessoal (0)
        };

        const url = id ? `${BASE_URL}/atalho_servico/${id}` : `${BASE_URL}/atalho_servico`;
        const method = id ? 'PUT' : 'POST';

        try {
            const response = await fetch(url, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!response.ok) throw new Error('Erro ao salvar Serviço');

            modalServico.classList.add('hidden');
            carregarAtalhosServico();
        } catch (error) {
            console.error(error);
            alert('Falha ao salvar o atalho de serviço.');
        }
    });

    // ==========================================
    // 6. DELETAR REGISTRO GENÉRICO (DELETE)
    // ==========================================

    async function deletarRegistro(endpoint, id, elementoCard, containerLista, nomeTipo) {
        if (!confirm(`Deseja realmente excluir este atalho de ${nomeTipo}?`)) return;

        try {
            const response = await fetch(`${BASE_URL}/${endpoint}/${id}`, {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' }
            });

            if (!response.ok) throw new Error('Falha ao excluir');

            elementoCard.remove();

            if (containerLista.children.length === 0) {
                containerLista.innerHTML = `<p class="text-gray-500 italic text-sm">Nenhum atalho de ${nomeTipo} cadastrado.</p>`;
            }
        } catch (error) {
            console.error(error);
            alert(`Erro ao tentar excluir o atalho de ${nomeTipo}.`);
        }
    }

    // ==========================================
    // 7. INICIALIZAÇÃO
    // ==========================================
    carregarAtalhosIP();
    carregarAtalhosServico();
});