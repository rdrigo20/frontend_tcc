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
    const listaIp = document.getElementById('lista-atalhos-ip');
    const listaServico = document.getElementById('lista-atalhos-servico');

    // Modal IP
    const modalIp = document.getElementById('modal-ip');
    const tituloModalIp = document.getElementById('titulo-modal-ip');
    const formIp = document.getElementById('form-ip');
    const inputIdIp = document.getElementById('id_ip');
    const inputNomeIp = document.getElementById('nome_ip');
    const inputEnderecoIp = document.getElementById('endereco_ip');

    // Modal Serviço
    const modalServico = document.getElementById('modal-servico');
    const tituloModalServico = document.getElementById('titulo-modal-servico');
    const formServico = document.getElementById('form-servico');
    const inputIdService = document.getElementById('id_service');
    const inputNomeService = document.getElementById('nome_service');
    const inputPortService = document.getElementById('port_service');
    const selectProtocolService = document.getElementById('protocol_service');
    const selectChainService = document.getElementById('chain_service');
    const inputIpService = document.getElementById('ip_service');
    const inputAllowedService = document.getElementById('allowed_service');

    // ==========================================
    // 3. CONTROLE DOS MODAIS
    // ==========================================
    document.getElementById('btn-abrir-modal-ip').addEventListener('click', () => {
        formIp.reset();
        inputIdIp.value = '';
        tituloModalIp.textContent = 'Cadastrar Atalho de IP';
        modalIp.classList.remove('hidden');
        inputNomeIp.focus();
    });

    document.getElementById('btn-fechar-modal-ip').addEventListener('click', () => {
        modalIp.classList.add('hidden');
    });

    document.getElementById('btn-abrir-modal-servico').addEventListener('click', () => {
        formServico.reset();
        inputIdService.value = '';
        inputAllowedService.value = 'any'; // Padrão seguro
        tituloModalServico.textContent = 'Cadastrar Atalho de Serviço';
        modalServico.classList.remove('hidden');
        inputNomeService.focus();
    });

    document.getElementById('btn-fechar-modal-servico').addEventListener('click', () => {
        modalServico.classList.add('hidden');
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
                        <button class="btn-editar text-blue-600 hover:bg-blue-100 p-2 rounded-full transition-colors" title="Editar IP">✏️</button>
                        <button class="btn-deletar text-red-600 hover:bg-red-100 p-2 rounded-full transition-colors" title="Excluir IP">🗑️</button>
                    </div>
                `;

                card.querySelector('.btn-editar').addEventListener('click', () => {
                    inputIdIp.value = item.id;
                    inputNomeIp.value = item.meta.nome_atalho_ip;
                    inputEnderecoIp.value = item.meta.ip_atalho_ip;
                    tituloModalIp.textContent = 'Editar Atalho de IP';
                    modalIp.classList.remove('hidden');
                });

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
            // Aponta para o endpoint em inglês: /atalho_service/usuario/{id}
            const response = await fetch(`${BASE_URL}/atalho_service/usuario/${userId}`);
            if (!response.ok) throw new Error('Erro ao buscar Serviços');

            const dados = await response.json();
            listaServico.innerHTML = '';

            if (!Array.isArray(dados) || dados.length === 0) {
                listaServico.innerHTML = '<p class="text-gray-500 italic text-sm">Nenhum atalho de serviço cadastrado.</p>';
                return;
            }

            dados.forEach(item => {
                if (!item.meta || !item.meta.nome_atalho_service) return;

                const m = item.meta;
                const portaTexto = m.port_atalho_service ? `${m.port_atalho_service}/${(m.protocol_atalho_service || 'tcp').toUpperCase()}` : '';
                const chainTexto = m.chain_atalho_service ? `| ${m.chain_atalho_service}` : '';
                const ipTexto = m.ip_atalho_service ? `(${m.ip_atalho_service})` : '';

                const card = document.createElement('div');
                card.className = 'flex justify-between items-center p-3 border border-gray-200 rounded-lg hover:bg-purple-50/40 transition-colors';
                
                card.innerHTML = `
                    <div>
                        <div class="font-bold text-purple-700">${m.nome_atalho_service}</div>
                        <div class="text-xs text-gray-600 font-mono mt-0.5">
                            ${portaTexto} ${chainTexto} ${ipTexto}
                        </div>
                    </div>
                    <div class="flex items-center gap-2">
                        <button class="btn-editar text-purple-600 hover:bg-purple-100 p-2 rounded-full transition-colors" title="Editar Serviço">✏️</button>
                        <button class="btn-deletar text-red-600 hover:bg-red-100 p-2 rounded-full transition-colors" title="Excluir Serviço">🗑️</button>
                    </div>
                `;

                card.querySelector('.btn-editar').addEventListener('click', () => {
                    inputIdService.value = item.id;
                    inputNomeService.value = m.nome_atalho_service || '';
                    inputPortService.value = m.port_atalho_service || '';
                    selectProtocolService.value = m.protocol_atalho_service || 'tcp';
                    selectChainService.value = m.chain_atalho_service || 'INPUT';
                    inputIpService.value = m.ip_atalho_service || '';
                    inputAllowedService.value = m.allowed_atalho_service || 'any';

                    tituloModalServico.textContent = 'Editar Atalho de Serviço';
                    modalServico.classList.remove('hidden');
                });

                card.querySelector('.btn-deletar').addEventListener('click', () => {
                    deletarRegistro('atalho_service', item.id, card, listaServico, 'serviço');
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
    formIp.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const id = inputIdIp.value;
        const nomeLimpo = inputNomeIp.value.trim().replace(/\s+/g, '_');
        
        const payload = {
            user_id: userId,
            titulo: nomeLimpo,
            conteudo: 'Atalho pessoal de endereço IP',
            nome_atalho_ip: nomeLimpo,
            ip_atalho_ip: inputEnderecoIp.value.trim(),
            escopo_atalho_ip: 0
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

    formServico.addEventListener('submit', async (e) => {
        e.preventDefault();

        const id = inputIdService.value;
        const nomeLimpo = inputNomeService.value.trim().replace(/\s+/g, '_');

        // Chaves exatas do seu arquivo atalho_service_create.php
        const payload = {
            user_id: userId,
            titulo: nomeLimpo,
            conteudo: 'Atalho pessoal de serviço de rede',
            nome_atalho_service: nomeLimpo,
            ip_atalho_service: inputIpService.value.trim(),
            escopo_atalho_service: 0,
            port_atalho_service: parseInt(inputPortService.value, 10),
            chain_atalho_service: selectChainService.value,
            protocol_atalho_service: selectProtocolService.value,
            allowed_atalho_service: inputAllowedService.value.trim()
        };

        const url = id ? `${BASE_URL}/atalho_service/${id}` : `${BASE_URL}/atalho_service`;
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