package uk.thewyj.app.ui

import uk.thewyj.app.R
import androidx.compose.ui.res.stringResource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.LifecycleResumeEffect
import kotlinx.coroutines.launch
import uk.thewyj.app.AppGraph
import uk.thewyj.app.core.design.ThewyjCard
import uk.thewyj.app.core.design.ThewyjOutlinedButton
import uk.thewyj.app.core.design.ThewyjTextButton
import uk.thewyj.app.core.network.ApiCall
import uk.thewyj.app.core.network.ApiFailureKind
import uk.thewyj.app.core.network.RechargeReviewInbox

@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun RechargeReviewInboxEntry(accountId: String) {
    val repository = AppGraph.sessionRepository
    val scope = rememberCoroutineScope()
    val links = LocalUriHandler.current
    var inbox by remember(accountId) { mutableStateOf<RechargeReviewInbox?>(null) }
    var page by remember(accountId) { mutableIntStateOf(1) }
    var refresh by remember(accountId) { mutableIntStateOf(0) }
    var expanded by remember(accountId) { mutableStateOf(false) }
    var loading by remember(accountId) { mutableStateOf(false) }
    var error by remember(accountId) { mutableIntStateOf(0) }
    var marking by remember(accountId) { mutableStateOf(false) }

    LifecycleResumeEffect(accountId) {
        refresh += 1
        onPauseOrDispose { }
    }
    LaunchedEffect(accountId, page, refresh) {
        loading = true
        error = 0
        when (val result = repository.rechargeReviewInbox(accountId, page)) {
            is ApiCall.Success -> inbox = result.value
            is ApiCall.Failure -> {
                if (result.kind == ApiFailureKind.AUTHENTICATION) {
                    inbox = null
                    expanded = false
                } else error = R.string.review_notice_failed
            }
        }
        loading = false
    }

    val current = inbox ?: return
    if (current.total == 0) return
    ThewyjCard(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 4.dp)) {
        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(stringResource(R.string.review_notice_title), fontWeight = FontWeight.SemiBold)
            ThewyjOutlinedButton(onClick = { expanded = true }) { Text(stringResource(R.string.review_notice_view)) }
        }
    }
    if (!expanded) return
    ModalBottomSheet(onDismissRequest = { expanded = false }) {
        LazyColumn(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            item {
                Text(stringResource(R.string.review_notice_title), style = MaterialTheme.typography.titleLarge)
                if (loading) Text(stringResource(R.string.review_notice_loading))
                if (error != 0) {
                    Text(stringResource(error), color = MaterialTheme.colorScheme.error)
                    ThewyjTextButton(onClick = { refresh += 1 }, enabled = !loading) { Text(stringResource(R.string.retry)) }
                }
            }
            items(current.notices, key = { it.id }) { notice ->
                ThewyjCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(notice.title, fontWeight = FontWeight.SemiBold)
                        Text(notice.body, style = MaterialTheme.typography.bodyMedium)
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            notice.reviewUrl?.let { url ->
                                ThewyjTextButton(onClick = {
                                    if (runCatching { links.openUri(url) }.isFailure) error = R.string.review_notice_link_failed
                                }) { Text(stringResource(R.string.review_notice_link)) }
                            }
                            if (!notice.read) ThewyjTextButton(
                                enabled = !marking,
                                onClick = {
                                    marking = true
                                    scope.launch {
                                        when (val result = repository.markRechargeReviewRead(accountId, notice.id)) {
                                            is ApiCall.Success -> refresh += 1
                                            is ApiCall.Failure -> {
                                                if (result.kind == ApiFailureKind.AUTHENTICATION) {
                                                    inbox = null
                                                    expanded = false
                                                } else error = R.string.review_notice_read_failed
                                            }
                                        }
                                        marking = false
                                    }
                                },
                            ) { Text(stringResource(R.string.review_notice_read)) }
                        }
                    }
                }
            }
            if (current.page > 1 || current.hasNextPage) item {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    ThewyjTextButton(onClick = { page = current.page - 1 }, enabled = !loading && current.page > 1) {
                        Text(stringResource(R.string.previous_page))
                    }
                    ThewyjTextButton(onClick = { page = current.page + 1 }, enabled = !loading && current.hasNextPage) {
                        Text(stringResource(R.string.next_page))
                    }
                }
            }
        }
    }
}
